'use strict';

/**
 * Deterministic technical linter for amended SEC Regulation S-P (17 CFR 248.30)
 * incident-response & breach-notice JSON configurations.
 * Large entities deadline: Dec 3, 2025. Smaller entities deadline: June 3, 2026.
 * Technical configuration preflight only; not legal advice or SEC certification.
 */

function parseDateMs(val) {
  if (!val) return NaN;
  const t = Date.parse(String(val));
  return Number.isFinite(t) ? t : NaN;
}

function lintRegSpObject(obj, fileName = 'config.json') {
  const findings = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return [{
      ruleId: 'REGSP-000',
      severity: 'HIGH',
      file: fileName,
      message: 'Root JSON must be an object describing incident-response or breach-notice metadata.'
    }];
  }

  const add = (ruleId, severity, message) => findings.push({ ruleId, severity, file: fileName, message });

  if (!obj.writtenIncidentResponseProgram || obj.writtenIncidentResponseProgram !== true) {
    add('REGSP-001', 'CRITICAL', 'writtenIncidentResponseProgram must be true under amended 17 CFR 248.30(a)(3) (in force for large entities Dec 3, 2025; smaller entities June 3, 2026).');
  }

  const maxNoticeDays = Number(obj.customerNoticeMaxDays);
  if (!Number.isFinite(maxNoticeDays) || maxNoticeDays <= 0 || maxNoticeDays > 30) {
    add('REGSP-002', 'CRITICAL', 'customerNoticeMaxDays must be <= 30 days ("as soon as practicable, but not later than 30 days" after awareness).');
  }

  const discoveredMs = parseDateMs(obj.discoveredAt);
  const dueMs = parseDateMs(obj.noticeDueAt);
  if (obj.discoveredAt || obj.noticeDueAt) {
    if (!Number.isFinite(discoveredMs) || !Number.isFinite(dueMs)) {
      add('REGSP-003', 'HIGH', 'discoveredAt and noticeDueAt must be valid ISO-8601 timestamps when tracking an active incident.');
    } else {
      const diffDays = (dueMs - discoveredMs) / 86400000;
      const agDelay = obj.agNationalSecurityDelayWrittenNotice === true;
      if (diffDays < 0) {
        add('REGSP-003', 'CRITICAL', 'noticeDueAt precedes discoveredAt.');
      } else if (diffDays > 30 && !agDelay) {
        add('REGSP-003', 'CRITICAL', `noticeDueAt is ${diffDays.toFixed(1)} days after discoveredAt (>30d) without agNationalSecurityDelayWrittenNotice=true from the U.S. Attorney General.`);
      }
    }
  }

  const vendorHours = Number(obj.serviceProviderNoticeMaxHours);
  if (!Number.isFinite(vendorHours) || vendorHours <= 0 || vendorHours > 72) {
    add('REGSP-004', 'CRITICAL', 'serviceProviderNoticeMaxHours must be <= 72 hours (written contract SLA for covered service providers).');
  }

  if (obj.customerNoticeDelayAllowedWithoutAg === true) {
    add('REGSP-005', 'CRITICAL', 'Notice delay is permitted only upon written U.S. Attorney General national-security/public-safety determination.');
  }

  const requiredElements = ['incidentDescription', 'sensitiveInfoTypes', 'contactChannel', 'remediationSteps'];
  const presentElements = Array.isArray(obj.noticeRequiredFields) ? obj.noticeRequiredFields : [];
  for (const field of requiredElements) {
    if (!presentElements.includes(field)) {
      add('REGSP-006', 'MEDIUM', `noticeRequiredFields missing recommended element "${field}" for customer breach notifications.`);
    }
  }

  if (obj.disposalControlsDocumented !== true) {
    add('REGSP-007', 'HIGH', 'disposalControlsDocumented should be true (proper disposal of consumer/customer report information).');
  }

  if (obj.recordkeepingRetentionYears !== undefined && Number(obj.recordkeepingRetentionYears) < 5) {
    add('REGSP-008', 'HIGH', 'recordkeepingRetentionYears should satisfy SEC/advisor/broker-dealer recordkeeping retention (typically >= 5 years; verify applicable rule).');
  }

  if (obj.annualProgramReview === false) {
    add('REGSP-009', 'MEDIUM', 'Periodic incident-response program assessment/review should remain enabled.');
  }

  return findings;
}

function lintRegSpJson(jsonText, fileName = 'config.json') {
  try {
    return lintRegSpObject(JSON.parse(jsonText), fileName);
  } catch (err) {
    return [{
      ruleId: 'REGSP-PARSE',
      severity: 'HIGH',
      file: fileName,
      message: `Invalid JSON: ${err.message}`
    }];
  }
}

function toSarif(findings, version = '1.0.0') {
  const levelMap = { CRITICAL: 'error', HIGH: 'error', MEDIUM: 'warning', LOW: 'note' };
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: {
        driver: {
          name: 'SEC Reg S-P 30-Day Breach Notice Linter',
          version,
          informationUri: 'https://tryouraitools.com/tools/sec-reg-sp-ria-30-day-breach-notice-generator/'
        }
      },
      results: findings.map((f) => ({
        ruleId: f.ruleId,
        level: levelMap[f.severity] || 'warning',
        message: { text: f.message },
        locations: [{ physicalLocation: { artifactLocation: { uri: f.file } } }]
      }))
    }]
  };
}

module.exports = { lintRegSpObject, lintRegSpJson, toSarif };
