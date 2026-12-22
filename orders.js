import express from 'express';
import nodemailer from 'nodemailer';
import {resolveOrderedItem} from './pizza-addons.js';

const recipient = process.env.ORDER_EMAIL;

export function registerOrders(app, catalog) {
  const prices = new Map(catalog.map(item => [item.key, item]));
  const { SMTP_USER: user, SMTP_PASS: pass } = process.env;
  const port = Number(process.env.SMTP_PORT || 465);
  const mail = recipient && user && pass && nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.yandex.ru', port, secure: port === 465,
    requireTLS: port !== 465, auth: {user, pass},
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
  });
  function logMailError(stage, error) {
    // Log only transport codes. SMTP responses can contain mailbox addresses.
    const code = String(error?.code || 'UNKNOWN').replace(/[^A-Z0-9_]/g,'').slice(0,32);
    const status = Number(error?.responseCode) || 0;
    console.error('ORDER_MAIL', stage, code, status);
  }
  if (mail) {
    mail.verify().then(() => console.info('ORDER_MAIL connection OK'))
      .catch(error => logMailError('connection', error));
  }
  const pending = new Map();
  const attempts = new Map();
  setInterval(() => {
    for (const map of [pending, attempts]) {
      for (const [key, entry] of map) if (entry.until <= Date.now()) map.delete(key);
    }
  }, 60000).unref();

  app.get('/api/checkout-status', (_req,res) => res.set('Cache-Control','no-store').json({available:Boolean(mail)}));
  app.post('/api/order', express.json({limit:'24kb'}), async (req,res) => {
    res.set('Cache-Control','no-store');
    if (!mail) return res.sendStatus(503);
    const {requestId,phone,items,consent,consentVersion} = req.body || {};
    if (consent !== true || consentVersion !== '2026-12-23' || typeof phone !== 'string' || !/^\+7\d{10}$/.test(phone) ||
        typeof requestId !== 'string' || !/^[a-f\d-]{36}$/i.test(requestId) ||
        !Array.isArray(items) || !items.length || items.length > prices.size) return res.sendStatus(400);
    const seen = new Set();
    const lines = [];
    let total = 0;
    for (const row of items) {
      const item = resolveOrderedItem(prices,row?.key);
      if (!item || seen.has(item.key) || !Number.isInteger(row.qty) || row.qty<1 || row.qty>99) return res.sendStatus(400);
      seen.add(item.key);
      const amount = row.qty * item.price;
      lines.push(item.name+' — '+row.qty+' × '+item.price+' ₽ = '+amount+' ₽'+(item.toppings?'\n    Дополнительно: '+item.toppings.join(', '):''));
      total += amount;
    }
    const signature = JSON.stringify([phone,lines]);
    let entry = pending.get(requestId);
    if (entry && entry.signature !== signature) return res.sendStatus(409);
    if (!entry) {
      const source = req.ip;
      const now = Date.now();
      let rate = attempts.get(source);
      if (!rate || rate.until <= now) attempts.set(source, rate={count:0,until:now+60000});
      if (++rate.count > 20) return res.sendStatus(429);
      const number = requestId.slice(0,8).toUpperCase();
      const text = ['Новая заявка № '+number,'Телефон покупателя: '+phone,'Согласие на обработку ПД: '+consentVersion+'; получено '+new Date(now).toISOString(),' ',...lines,'','Сумма блюд: '+total+' ₽','Перезвоните покупателю для подтверждения.'].join('\n');
      const delivery = mail.sendMail({from:user,to:recipient,subject:'РопиРолл · заказ № '+number,text});
      entry={signature,delivery,until:now+86400000};
      pending.set(requestId,entry);
    }
    try {
      const result = await entry.delivery;
      if (!result.accepted?.length) throw new Error('Mail rejected');
      res.json({sent:true,number:requestId.slice(0,8).toUpperCase()});
    } catch (error) {
      logMailError('send', error);
      pending.delete(requestId);
      res.sendStatus(503);
    }
  });
}
