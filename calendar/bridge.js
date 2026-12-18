/*
 * The calendar runs in an iframe inside the Projera app (src/user/calendar/Calendar.tsx).
 * This file is the only place that talks to the app, with window.postMessage.
 *
 * App to calendar: { source: "projera-app", type: "context", session, project, projects, portraits, people }
 *   session   new on every app load: the calendar then drops what it stored and starts from the demo
 *             data again, like the app does, so both start equal.
 *   project   the open project ({ id, name }), projects: the projects the search can switch to,
 *   portraits photo URLs by person name, so people with a portrait show it instead of initials,
 *   people    every employee of the project as Employees has them: { name, no, team, phone, email, stay },
 *             stay is { property, start, end, rotation } (DD.MM.YYYY, end empty for an open end) or null.
 *             The calendar shows exactly these people: someone deleted or moved to another project in
 *             the app leaves the calendar, a new or changed stay moves there too.
 *
 * Calendar to app: { source: "projera-calendar", type, ...data }
 *   navigate        { to }               go to an app path, for example "/user/properties/new"
 *   open-employee   { name }             open that employee's panel in Employees
 *   select-project  { id }               switch the open project
 *   open-record     { kind, name }       a car, supplier or request picked in the calendar search
 *   request-housing { beds, from, to, housingType, note }   the Request housing panel was sent
 *   open-wizard     { flow }             "add-employees" or "add-cleaning": open it full screen
 *   close-wizard    { stay }             leave the wizard; stay is the stay to show, if any
 *   employees       { list }             employees created in the calendar: { no, name, team, phone, placed }
 *   stays           { list }             the current or next stay of each person whose stay changed here:
 *                                        { name, stay: { property, start, end, rotation } or null }
 *
 * Opened on its own (no app around it) every call is a no-op and the calendar keeps its
 * original behaviour: it shows a toast instead.
 */
window.CalendarBridge = (function () {
  'use strict';
  const embedded = window.parent !== window;
  const context = { session: null, project: null, projects: null, portraits: {}, people: [] };
  const listeners = [];
  let received = false;

  window.addEventListener('message', e => {
    const d = e.data;
    if (e.source !== window.parent || !d || d.source !== 'projera-app' || d.type !== 'context')
      return;
    context.session = d.session || null;
    context.project = d.project || null;
    context.projects = d.projects || null;
    context.portraits = d.portraits || {};
    context.people = d.people || [];
    received = true;
    listeners.forEach(fn => fn(context));
  });

  /** Sends a message to the app. Returns false when there is no app, so the caller can fall back. */
  function post(type, data) {
    if (!embedded)
      return false;
    window.parent.postMessage(Object.assign({ source: 'projera-calendar', type }, data), '*');
    return true;
  }

  /* What the app asked for in the iframe address: #add-employees, #add-cleaning, #capacity, #stay=<id>. */
  const start = /^#(add-employees|add-cleaning|capacity|stay=[\w-]+)$/.exec(location.hash || '');

  if (embedded)
    post('ready', {});

  return {
    embedded,
    context,
    post,
    start: start ? start[1] : null,
    inWizardRoute: !!start && start[1].startsWith('add-'),
    photo: name => context.portraits[name] || null,
    /* The context can arrive before calendar.js has run, so a late listener gets it at once. */
    onContext: fn => {
      listeners.push(fn);
      if (received)
        fn(context);
    },
  };
})();
