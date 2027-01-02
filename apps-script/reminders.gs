// Reminder emails, sent from the owner's own Google account by Google Apps Script.
//
// Run install() once. Every hour it looks at learners who switched reminders on, and writes to
// those whose chosen hour it is, on a chosen day, if they have not practised yet that day.

const PROJECT = 'michi-japanese';
const APP_URL = 'https://vic-nas.github.io/michi/';

// After a long silence, write less often, then stop. Nobody likes being nagged. Someone who signed
// in but never practised hears less still.
const WEEKLY_AFTER_DAYS = 14;
const STOP_AFTER_DAYS = 60;
const NEVER_STARTED_DAYS = 14;
// Google sometimes misses an hourly run, so a reminder may still go out this many hours late.
const LATE_HOURS = 2;

function install() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('remind').timeBased().everyHours(1).create();
}

function remind() {
  const now = new Date();
  // One property per learner holds the last date written to, so nobody gets two in a day.
  const props = PropertiesService.getScriptProperties();
  let sent = 0;
  let skipped = 0;

  const waiting = [];
  learnersWithReminders().forEach(learner => {
    // A record with odd values in it must not stop everybody else's reminder.
    try {
      const x = { learner: learner, local: localTime(now, learner.timeZone), last: props.getProperty('sent:' + learner.uid) || '' };
      if (due(x.learner, x.local, x.last)) waiting.push(x);
    } catch (err) {
      console.warn('Record skipped: ' + err);
      skipped++;
    }
  });

  // Longest without an email first, so the daily allowance is not always spent on the same people.
  waiting.sort((a, b) => (a.last < b.last ? -1 : a.last > b.last ? 1 : 0)).forEach(x => {
    if (MailApp.getRemainingDailyQuota() < 1) { skipped++; return; }
    try {
      if (optedOut(x.learner.uid)) return;
      send(x.learner);
      props.setProperty('sent:' + x.learner.uid, x.local.date);
      sent++;
    } catch (err) {
      console.warn('Reminder not sent: ' + err);
      skipped++;
    }
  });
  report(now, sent, skipped);
}

function localTime(now, zone) {
  let tz = zone || 'Etc/UTC';
  try {
    Utilities.formatDate(now, tz, 'H');
  } catch (err) {
    tz = 'Etc/UTC';
  }
  return {
    hour: Number(Utilities.formatDate(now, tz, 'H')),
    day: Number(Utilities.formatDate(now, tz, 'u')) % 7, // Sunday is 0, as in the app
    date: Utilities.formatDate(now, tz, 'yyyy-MM-dd'),
  };
}

const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

function due(learner, local, lastSent) {
  const reminder = learner.reminder || {};
  if (!reminder.on || learner.holiday || lastSent === local.date) return false;
  if (!(local.hour >= reminder.hour && local.hour <= reminder.hour + LATE_HOURS)) return false;
  if ((reminder.days || []).indexOf(local.day) < 0 || learner.lastStudyDay === local.date) return false;
  if (!learner.lastStudyDay) {
    return daysBetween(new Date(learner.createdAt || 0).toISOString().slice(0, 10), local.date) <= NEVER_STARTED_DAYS;
  }
  const away = daysBetween(learner.lastStudyDay, local.date);
  if (away > STOP_AFTER_DAYS) return false;
  // Weekly: on the first chosen day that comes a week or more after the last email.
  return away <= WEEKLY_AFTER_DAYS || !lastSent || daysBetween(lastSent, local.date) >= 7;
}

function send(learner) {
  const name = String(learner.name || '').replace(/[^\p{L}\p{M} '.-]/gu, '').split(' ')[0].slice(0, 30);
  MailApp.sendEmail({
    to: learner.email,
    name: 'Michi',
    subject: 'A little Japanese today?',
    body: (name ? 'Hi ' + name + ',\n\n' : 'Hi,\n\n')
      + 'You have not practised yet today. Even five minutes keeps what you learned from slipping.\n\n'
      + APP_URL + '\n\n'
      + (learner.optToken
        ? 'Stop these emails: ' + APP_URL + '#off/' + learner.uid + '.' + learner.optToken + '\n'
        : 'To stop these emails, open the app, go to Settings and switch off Email reminder.\n'),
  });
}

const BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';

function call(url, options) {
  return UrlFetchApp.fetch(url, Object.assign({
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': PROJECT },
  }, options));
}

/** Whether this learner tapped "stop these emails". */
function optedOut(uid) {
  const response = call(BASE + '/optout/' + uid, { method: 'get', muteHttpExceptions: true });
  if (response.getResponseCode() === 404) return false;
  if (response.getResponseCode() === 200) return true;
  throw new Error('Could not check: ' + response.getResponseCode());
}

/** For the owner page: when the script last ran and what it did today. */
function report(now, sent, skipped) {
  const props = PropertiesService.getScriptProperties();
  const day = now.toISOString().slice(0, 10);
  const before = JSON.parse(props.getProperty('totals') || '{}');
  const totals = before.day === day ? before : { day: day, sent: 0, skipped: 0 };
  totals.sent += sent;
  totals.skipped += skipped;
  props.setProperty('totals', JSON.stringify(totals));
  call(BASE + '/status/reminders', {
    method: 'patch',
    muteHttpExceptions: true,
    payload: JSON.stringify({ fields: {
      at: { integerValue: String(now.getTime()) },
      sent: { integerValue: String(totals.sent) },
      skipped: { integerValue: String(totals.skipped) },
    } }),
  });
}

/** Read only learners who asked for reminders, to stay well inside the free read allowance. */
function learnersWithReminders() {
  const response = call(BASE + ':runQuery', {
    method: 'post',
    payload: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'users' }],
        where: { fieldFilter: { field: { fieldPath: 'reminder.on' }, op: 'EQUAL', value: { booleanValue: true } } },
        limit: 2000,
      },
    }),
  });
  return JSON.parse(response.getContentText())
    .filter(row => row.document)
    .map(row => {
      const learner = decode({ mapValue: { fields: row.document.fields } });
      learner.uid = row.document.name.split('/').pop();
      return learner;
    });
}

function decode(value) {
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decode);
  if ('mapValue' in value) {
    const out = {};
    const fields = value.mapValue.fields || {};
    Object.keys(fields).forEach(key => { out[key] = decode(fields[key]); });
    return out;
  }
  return null;
}
