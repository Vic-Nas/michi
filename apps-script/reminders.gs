// Reminder emails, sent from the owner's own Google account by Google Apps Script.
//
// Run install() once. Every hour it looks at learners who switched reminders on, and writes to
// those whose chosen hour it is, on a chosen day, if they have not practised yet that day.

const PROJECT = 'michi-japanese';
const APP_URL = 'https://vic-nas.github.io/michi/';

// After a long silence, write less often, then stop. Nobody likes being nagged.
const WEEKLY_AFTER_DAYS = 14;
const STOP_AFTER_DAYS = 60;

function install() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('remind').timeBased().everyHours(1).create();
}

function remind() {
  const now = new Date();
  // One property per learner holds the last date written to, so nobody gets two in a day.
  const props = PropertiesService.getScriptProperties();

  learnersWithReminders().forEach(learner => {
    const local = localTime(now, learner.timeZone);
    const key = 'sent:' + learner.uid;
    if (!due(learner, local) || props.getProperty(key) === local.date) return;
    if (MailApp.getRemainingDailyQuota() < 1) return;
    try {
      send(learner);
      props.setProperty(key, local.date);
    } catch (err) {
      console.warn('Reminder not sent: ' + err);
    }
  });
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

function due(learner, local) {
  const reminder = learner.reminder || {};
  if (!reminder.on || learner.holiday || reminder.hour !== local.hour) return false;
  if ((reminder.days || []).indexOf(local.day) < 0 || learner.lastStudyDay === local.date) return false;
  if (!learner.lastStudyDay) return true;
  const away = Math.round((Date.parse(local.date) - Date.parse(learner.lastStudyDay)) / 86400000);
  if (away > STOP_AFTER_DAYS) return false;
  return away <= WEEKLY_AFTER_DAYS || away % 7 === 0;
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
      + 'To stop these emails, open the app, go to Settings and switch off Email reminder.\n',
  });
}

/** Read only learners who asked for reminders, to stay well inside the free read allowance. */
function learnersWithReminders() {
  const url = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents:runQuery';
  const response = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': PROJECT },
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
