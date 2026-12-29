#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const rules = require('./regSpRules');

const filePath = process.argv[2];
if (!filePath || !fs.existsSync(filePath)) {
  console.error('Usage: node src/cli.js <reg-sp-config.json>');
  process.exit(1);
}

const findings = rules.lintRegSpJson(fs.readFileSync(filePath, 'utf8'), path.basename(filePath));
console.log(JSON.stringify({
  findings,
  count: findings.length,
  note: 'Technical config preflight for amended SEC Reg S-P (17 CFR 248.30). Not legal advice.',
  soloPass9: 'https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx',
  teamPass49: 'https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce',
  claim: 'https://us-compliance-api.tryouraitools.com/claim'
}, null, 2));
