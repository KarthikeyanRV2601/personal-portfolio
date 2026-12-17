import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import nodemailer from 'nodemailer';

const require = createRequire(import.meta.url);
const output = fs.mkdtempSync(path.resolve('node_modules/.contact-tests-'));
after(() => fs.rmSync(output, { recursive: true, force: true }));
execFileSync(process.execPath, [
  require.resolve('typescript/bin/tsc'), 'src/pages/api/sendEmail.ts', '--outDir', output,
  '--module', 'commonjs', '--target', 'es2022', '--moduleResolution', 'node',
  '--resolveJsonModule', '--esModuleInterop', '--skipLibCheck', '--strict',
], { stdio: 'inherit' });

const handler = require(path.join(output, 'pages/api/sendEmail.js')).default;
const { contactDraft, submitContact, validateContactForm } = require(path.join(output, 'lib/contact.js'));
const config = require('../src/app/data/contactPage.json');
const data = {
  name: { value: '  Test Visitor  ' },
  email: { value: 'visitor+work@example.org' },
  interest: { value: config.interestsDropDownData.data[0].value },
  projectTime: { value: config.projectTimeData.data[0].value },
  message: { value: 'First line & <more>\nSecond line? #2' },
};

async function request(body, method = 'POST', headers = {}) {
  const res = {
    headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    status(code) { this.code = code; return this; },
    json(payload) { this.payload = payload; return this; },
  };
  return handler({ method, headers: { 'content-type': 'application/json', ...headers }, body }, res);
}

beforeEach(t => {
  process.env.EMAIL_USER = 'sender@example.org';
  process.env.EMAIL_PASS = 'test mock data only';
  t.mock.method(nodemailer, 'createTransport', () => {
    throw new Error('Unexpected transport creation');
  });
});

test('the configuration check returns only a flag and never attempts SMTP', async () => {
  const result = await request(null, 'GET');
  assert.deepEqual(result.payload, { configured: true });
  assert.equal(result.headers['Cache-Control'], 'no-store');
  for (const key of ['EMAIL_USER', 'EMAIL_PASS']) {
    const old = process.env[key];
    process.env[key] = '   ';
    assert.deepEqual((await request(null, 'GET')).payload, { configured: false });
    assert.equal((await request(data)).code, 503);
    process.env[key] = old;
  }
  assert.equal(nodemailer.createTransport.mock.callCount(), 0);
});

test('invalid, cross-site and non-JSON submissions never reach the transport', async () => {
  assert.equal((await request(data, 'PUT')).code, 405);
  assert.equal((await request(data, 'POST', { 'sec-fetch-site': 'cross-site' })).code, 403);
  assert.equal((await request(data, 'POST', { 'content-type': 'text/plain' })).code, 415);
  for (const invalid of [null, {}, { ...data, email: 'bad' }, { ...data, name: { value: 42 } }]) {
    assert.equal((await request(invalid)).code, 400);
  }
  for (const [field, value] of [
    ['name', 'Test\r\nBcc: other@example.org'], ['email', 'a@example.org,b@example.org'],
    ['email', 'user@example.org\nCc: extra@example.org'], ['interest', 'unknown'], ['projectTime', ''],
    ['message', '  '], ['message', 'a'.repeat(5001)],
  ]) {
    assert.equal((await request({ ...data, [field]: { value } })).code, 400);
  }
  assert.equal(nodemailer.createTransport.mock.callCount(), 0);
});

test('one authenticated send goes to the portfolio inbox with a visitor reply address', async t => {
  const sendMail = t.mock.fn(async () => ({ accepted: [config.contactEmail] }));
  const log = t.mock.method(console, 'log', () => {});
  nodemailer.createTransport.mock.mockImplementation(() => ({ sendMail }));
  const result = await request({ ...data, to: 'ignore@example.org' });
  assert.equal(result.code, 200);
  assert.deepEqual(result.payload, { success: true });
  assert.equal(log.mock.callCount(), 0);
  assert.equal(sendMail.mock.callCount(), 1);
  const mail = sendMail.mock.calls[0].arguments[0];
  assert.equal(mail.from, 'sender@example.org');
  assert.equal(mail.to, config.contactEmail);
  assert.equal(mail.replyTo, data.email.value);
  assert.equal(mail.html, undefined);
  assert.equal(mail.subject, 'Portfolio message from Test Visitor');
  assert(mail.text.includes(data.message.value));
  assert.equal(nodemailer.createTransport.mock.calls[0].arguments[0].auth.pass, 'testmockdataonly');
});

test('authentication, timeout and rejection failures never report success or leak credentials', async t => {
  const log = t.mock.method(console, 'error', () => {});
  for (const code of ['EAUTH', 'ETIMEDOUT', null]) {
    const sendMail = t.mock.fn(async () => {
      if (code) throw Object.assign(new Error('sensitive SMTP details'), { code });
      return { accepted: [] };
    });
    nodemailer.createTransport.mock.mockImplementation(() => ({ sendMail }));
    const result = await request(data);
    assert.equal(result.code, 502);
    assert.equal(sendMail.mock.callCount(), 1);
    assert.doesNotMatch(JSON.stringify(result.payload), /sensitive|@|testmock/);
  }
  assert.deepEqual(log.mock.calls.map(call => call.arguments), [
    ['Contact email failed', 'authentication'], ['Contact email failed', 'timeout'], ['Contact email failed', 'delivery'],
  ]);
});

test('the email app fallback preserves the address and draft, including special characters', () => {
  const draft = new URL(contactDraft(validateContactForm(data).values));
  assert.equal(draft.protocol, 'mailto:');
  assert.equal(draft.pathname, config.contactEmail);
  assert.equal(draft.searchParams.get('subject'), 'Portfolio message from Test Visitor');
  for (const { value } of Object.values(data)) assert(draft.searchParams.get('body').includes(value.trim()));
});

test('only explicit JSON success lets the client clear a draft', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ success: true }));
  await submitContact(data);
  assert.equal(fetch.mock.calls[0].arguments[0], '/api/sendEmail');
  for (const response of [new Response('<html>Fallback</html>'), Response.json({}), Response.json({ success: false }),
    Response.json({ success: true }, { status: 502 })]) {
    fetch.mock.mockImplementation(async () => response);
    await assert.rejects(submitContact(data));
  }
  fetch.mock.mockImplementation(async () => { throw new Error('offline'); });
  await assert.rejects(submitContact(data));
});
