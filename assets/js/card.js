// Pure helpers for the punch card, shared by script.js and the tests.
export function validateCard(c) {
  const errs = {};
  if (!c.acts.length) errs.act = 'Punch at least one activity.';
  if (!c.riders) errs.riders = 'Punch how many riders are coming.';
  if (!c.day) errs.day = 'Punch the day you would like.';
  const contact = [];
  if (!c.name) contact.push('add a name');
  if ((c.phone.match(/\d/g) || []).length < 7) contact.push('add a WhatsApp number we can reply to');
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) contact.push('check the email address');
  if (contact.length) errs.contact = `Please ${contact.join(', ')}.`;
  return errs;
}

export function cardMessage(c, brand = 'HARDPOINT') {
  const lines = [
    `Hello, I'd like to request a ${brand} adventure day.`,
    `Activities: ${c.acts.join(', ')}`,
    `Riders: ${c.riders}`,
    `Day: ${c.day}`,
    `Start: ${c.start}`,
    `Name: ${c.name}`,
    `WhatsApp: ${c.phone}`
  ];
  if (c.email) lines.push(`Email: ${c.email}`);
  if (c.note) lines.push(`Note: ${c.note}`);
  lines.push('This is a request only. Please confirm what is possible.');
  return lines.join('\n');
}
