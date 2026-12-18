/*
 * Mock data of the calendar: Pegasus Data Centre (user-core.md 3). Dates are D.MM.YYYY text.
 * calendar.js builds the beds, the seeded stays and the cleaning routines from this.
 * Fictional people, companies and addresses, copied from the original prototype.
 */
window.CALENDAR_DATA = {
  /** Demo "today" of the calendar: the red line. */
  today: '20.10.2026',
  /** The timeline: 182 nights from this Monday. */
  start: '5.10.2026',
  nights: 182,

  /** Colour of a team, used on initials and team chips. Other teams are grey. */
  teamColours: { 'Team Nord': '#8e4ec6', 'Team Sør': '#d6409f', 'Electricians': '#0797b9' },

  /** Properties in calendar order. Apartments and hotels list their beds; the camp has rigs of 50 rooms. */
  properties: [
    { id: 'ytt', type: 'apartment', name: 'Yttermoveien 35', beds: ['Bedroom 1', 'Bedroom 2', 'Bedroom 3'] },
    { id: 'fra', type: 'apartment', name: 'Framnesveien 117', beds: ['Bedroom 1', 'Bedroom 2'] },
    { id: 'dro', type: 'apartment', name: 'Dronningensgate 63', beds: ['Bedroom 1', 'Bedroom 2', 'Bedroom 3'] },
    { id: 'fag', type: 'apartment', name: 'Fagerliveien 3', beds: ['Bedroom 1', 'Bedroom 2', 'Bedroom 3', 'Bedroom 4'] },
    { id: 'kon', type: 'apartment', name: 'Kongens gate 48', beds: ['Bedroom 1', 'Bedroom 2', 'Bedroom 3'] },
    { id: 'sjo', type: 'apartment', name: 'Sjøgata 14', beds: ['Bedroom 1', 'Bedroom 2'] },
    { id: 'sca', type: 'hotel', name: 'Scandic Narvik', contractEnd: '30.11.2026', beds: ['Room 101, bed 1', 'Room 101, bed 2', 'Room 102, bed 1', 'Room 102, bed 2', 'Room 103, bed 1', 'Room 201, bed 1', 'Room 201, bed 2', 'Room 201, bed 3'] },
    { id: 'peg', type: 'camp', name: 'Pegasus camp', rigs: [{ id: 'rA', name: 'Rig A', p: 'A' }, { id: 'rB', name: 'Rig B', p: 'B' }, { id: 'rC', name: 'Rig C', p: 'C' }] },
  ],
  addresses: { ytt: 'Yttermoveien 35, 8530 Bjerkvik', fra: 'Framnesveien 117, 8516 Narvik', dro: 'Dronningensgate 63, 8514 Narvik', fag: 'Fagerliveien 3, 8516 Narvik', kon: 'Kongens gate 48, 8514 Narvik', sjo: 'Sjøgata 14', sca: 'Kongens gate 33, 8514 Narvik', peg: 'Herjangsfjellet 1, 8530 Bjerkvik' },
  /** Who can do the cleaning. */
  suppliers: ['Narvik Renhold AS', 'Ofoten Camp AS', 'Bjerkvik Eiendom AS'],

  /** Named employees as the app's Employees has them (src/data/employees.ts): [name, team, bed, check-in, check-out]. No check-out is an open end. */
  employees: [
    ['Agnė Kazlauskienė', 'Electricians', 'dro-1', '12.10.2026', '22.10.2026'],
    ['Henrik Dahl', 'Team Sør', 'rC-22', '2.11.2026', '16.11.2026'],
    ['Nils Narvestad', 'Team Nord', 'rB-03', '6.10.2026', ''],
    ['Ola Berg', 'Team Sør', 'rA-01', '8.10.2026', '22.10.2026'],
    ['Patrick Foster', 'Team Nord', 'sca-1', '15.10.2026', '29.10.2026'],
    ['Reece Morgan', 'Team Sør', 'rB-14', '27.10.2026', '10.11.2026'],
    ['Simon Marshall', 'Team Nord', 'ytt-1', '14.10.2026', '28.10.2026'],
    ['Tomasz Wiśniewski', 'Team Nord', 'fra-1', '4.11.2026', '18.11.2026'],
    ['Erik Dahl', 'Team Sør', 'dro-2', '16.10.2026', '6.11.2026'],
    ['Erlend Vik', 'Team Nord', 'ytt-2', '14.10.2026', '28.10.2026'],
    ['Jon Arne Berg', 'Team Nord', 'ytt-3', '28.10.2026', '11.11.2026'],
    ['Kasper Lund', 'Team Nord', 'sca-7', '28.10.2026', '11.11.2026'],
    ['Lars Eide', 'Team Nord', 'dro-3', '12.10.2026', '30.10.2026'],
    ['Mantas Jonaitis', 'Electricians', 'sca-6', '15.10.2026', '29.10.2026'],
    ['Tomas Petraitis', 'Electricians', 'sca-3', '15.10.2026', '29.10.2026'],
  ],
  /** Camp crews on a 14 on, 14 off rotation. Names are made from these lists. */
  rotation: {
    until: '31.01.2027',
    startA: '12.10.2026',
    startB: '26.10.2026',
    firstNames: ['Andrius', 'Tomasz', 'Rune', 'Geir', 'Kjetil', 'Marius', 'Karol', 'Darius', 'Lukas', 'Adam', 'Pawel', 'Mikkel', 'Sindre', 'Even', 'Arne', 'Tor', 'Bjorn', 'Vidar', 'Espen', 'Jakub', 'Rasmus', 'Linus', 'Oskar', 'Per', 'Ole', 'Hans', 'Martin', 'Daniel', 'Kristian', 'Simen', 'Aleksander', 'Vytautas', 'Mantas', 'Ivan', 'Oleh', 'Stian', 'Thomas', 'Robert', 'Krzysztof', 'Eirik'],
    lastNames: ['Hansen', 'Johansen', 'Larsen', 'Olsen', 'Pedersen', 'Kowalski', 'Nowak', 'Kazlauskas', 'Haugen', 'Bakken', 'Strand', 'Lund', 'Vik', 'Wisniewski', 'Petrauskas', 'Karlsen', 'Jensen', 'Fossum', 'Brekke', 'Kristiansen', 'Andersen', 'Lewandowski', 'Zielinski', 'Vaitkus', 'Halvorsen', 'Iversen', 'Sandvik', 'Myhre', 'Dahle', 'Rønning'],
  },
  /** Employees with no bedroom (Standby), added after the crews. */
  standby: [['Jonas Lindqvist', 'Team Nord'], ['Reece Bright', 'Team Sør'], ['Reece Owens', 'Team Sør'], ['Ingrid Solberg', 'Team Sør'], ['Marta Kowalska', 'Team Sør'], ['Piotr Nowak', 'Electricians']],

  /** Cleaning routines. target is a property; rooms are beds ('rA-01' style ranges are built in calendar.js). every: days, 0 is one time. */
  cleaning: [
    { target: 'ytt', s: '9.10.2026', every: 14, by: 'Narvik Renhold AS' },
    { target: 'fra', s: '30.10.2026', every: 0, by: 'Narvik Renhold AS' },
    { rooms: ['sca-1', 'sca-2', 'sca-3', 'sca-4'], s: '7.10.2026', every: 14, by: 'Narvik Renhold AS' },
    { rooms: ['sca-6', 'sca-7', 'sca-8'], s: '16.10.2026', every: 14, by: 'Narvik Renhold AS' },
    { rooms: ['sca-5'], s: '28.10.2026', every: 0, kind: 'deep', by: 'Narvik Renhold AS' },
    { range: ['A', 1, 19], s: '5.10.2026', every: 14, by: 'Ofoten Camp AS' },
    { range: ['A', 20, 38], s: '14.10.2026', every: 14, by: 'Ofoten Camp AS' },
    { range: ['A', 1, 10], s: '2.11.2026', every: 0, kind: 'deep', by: 'Ofoten Camp AS' },
    { range: ['B', 1, 24], s: '8.10.2026', every: 14, by: 'Ofoten Camp AS' },
    { range: ['C', 1, 20], s: '6.10.2026', every: 21, by: 'Ofoten Camp AS' },
  ],

  /** Rows of the calendar search (Command K). The app replaces projects with its own list. */
  search: {
    projects: [{ id: 'pdc', name: 'Pegasus Data Centre', sub: 'Mecwide Nordics AS' }, { id: 'nh', name: 'Narvik Harbour', sub: 'Mecwide Nordics AS' }],
    cars: [{ id: 'c1', name: 'EK 84213', sub: 'Toyota Proace City · Yttermoveien 35' }, { id: 'c2', name: 'EK 91015', sub: 'Toyota Hilux · Pegasus camp, Rig C' }, { id: 'c3', name: 'EL 22817', sub: 'Skoda Octavia · Scandic Narvik' }],
    suppliers: [{ id: 's1', name: 'Narvik Renhold AS', sub: 'Cleaning' }, { id: 's2', name: 'Ofoten Camp AS', sub: 'Cleaning · Pegasus camp' }, { id: 's3', name: 'Bjerkvik Eiendom AS', sub: 'Landlord' }, { id: 's4', name: 'Narvik Bilutleie AS', sub: 'Car rental · 5 cars' }],
    requests: [{ id: 'r1', name: 'New housing, Pegasus Data Centre', sub: 'Lars Eriksen · New' }, { id: 'r2', name: 'Extend contract, Yttermoveien 35', sub: 'Kari Nilsen · In review' }, { id: 'r3', name: 'Extend contract, Yttermoveien 35', sub: 'Ingrid Hansen · Approved' }],
    actions: [{ id: 'addemp', name: 'Add employees', sub: 'Employees', icon: 'userp' }, { id: 'addprop', name: 'Add property', sub: 'Workspace', icon: 'properties' }, { id: 'req', name: 'Request housing', sub: 'Requests', icon: 'request' }, { id: 'addclean', name: 'Add cleaning', sub: 'Calendar', icon: 'clean' }, { id: 'cap', name: 'Check capacity', sub: 'Calendar', icon: 'cap' }],
  },

  /** Names in the sample file of Add employees ("Try the sample file, 120 rows"). */
  sampleFile: {
    name: 'crew-november.csv',
    firstNames: ['Ole', 'Jonas', 'Martin', 'Kasper', 'Tobias', 'Emil', 'Mathias', 'Sander', 'Henrik', 'Fredrik', 'Andreas', 'Magnus', 'Vegard', 'Øyvind', 'Lars', 'Kristoffer', 'Sebastian', 'Petter', 'Morten', 'Aleksander', 'Tomas', 'Rolandas', 'Marek', 'Michal', 'Dawid', 'Arturas', 'Jakob', 'Halvard', 'Eivind', 'Torstein'],
    lastNames: ['Nygaard', 'Berge', 'Solheim', 'Lien', 'Aune', 'Myklebust', 'Sletten', 'Kvam', 'Rønning', 'Hauge', 'Tangen', 'Engen', 'Lunde', 'Moe', 'Ruud', 'Kowalczyk', 'Zielinski', 'Mazur', 'Jankowski', 'Butkus', 'Sandnes', 'Våge', 'Grønli', 'Tveit', 'Eide', 'Holmen', 'Bakke', 'Hovland', 'Ness', 'Aas'],
  },
};
