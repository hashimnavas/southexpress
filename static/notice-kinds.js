// Family notices (/family/) and classifieds (/classifieds/): their kinds and fields. Shared by the server, the page builder and the browser.
// A field: [id, label, { most: letters, need, hint, type }]. keep: days that a family notice stays at its own address.
const words = (label, hint, most = 240) => ['words', label, { most, type: 'area', hint }];
export const KINDS = {
  birthday: { page: 'family', name: 'ജന്മദിനം', head: 'ജന്മദിനാശംസകൾ', keep: 90, when: 'പിറന്നാൾ ദിവസം', wish: 'ആശംസ നേരാം', agree: 'ഇത് പ്രസിദ്ധീകരിക്കാൻ പിറന്നാളുകാർക്ക് സമ്മതമാണ്. കുട്ടിയാണെങ്കിൽ ഞാൻ രക്ഷിതാവാണ്.',
    fields: [['name', 'പിറന്നാൾ ആരുടേത്?', { most: 40, need: 1 }], words('ആശംസ', 'ഒന്നോ രണ്ടോ വരി.'), ['by', 'ആശംസിക്കുന്നത്', { most: 80, hint: 'ഉദാ: അച്ഛൻ, അമ്മ, ചേച്ചി' }]] },
  wedding: { page: 'family', name: 'വിവാഹം', head: 'വിവാഹിതരാകുന്നു', keep: 90, when: 'പത്രത്തിൽ വരേണ്ട ആദ്യ ദിവസം', wish: 'ആശംസ നേരാം', agree: 'രണ്ടുപേർക്കും ഇത് പ്രസിദ്ധീകരിക്കാൻ സമ്മതമാണ്. ഇരുവർക്കും നിയമപ്രകാരമുള്ള വിവാഹപ്രായമായി.',
    fields: [['name', 'ഒന്നാമത്തെ പേര്', { most: 40, need: 1 }], ['name2', 'രണ്ടാമത്തെ പേര്', { most: 40, need: 1 }], ['date', 'വിവാഹദിവസം', { type: 'date', need: 1 }], ['place', 'സ്ഥലം', { most: 80, hint: 'ഹാൾ, നാട്' }], words('കുറിപ്പ്', 'വീട്ടുപേരും മാതാപിതാക്കളുടെ പേരും ഇവിടെ എഴുതാം.'), ['by', 'അറിയിക്കുന്നത്', { most: 80 }]] },
  obituary: { page: 'family', name: 'ചരമം', head: 'ചരമം', keep: 365, wish: 'ആദരാഞ്ജലി', agree: 'ഈ വിവരം ശരിയാണ്. പ്രസിദ്ധീകരിക്കാൻ അടുത്ത ബന്ധുക്കൾക്ക് സമ്മതമാണ്.',
    fields: [['name', 'പരേതന്റെ / പരേതയുടെ പേര്', { most: 50, need: 1 }], ['age', 'വയസ്സ്', { type: 'number', need: 1 }], ['place', 'നാട്', { most: 60, need: 1, hint: 'വീട്ടുപേരും ചേർക്കാം.' }], ['date', 'അന്തരിച്ച ദിവസം', { type: 'date', need: 1 }], ['rites', 'സംസ്കാരം', { most: 100, hint: 'എപ്പോൾ, എവിടെ' }], words('കുടുംബം', 'ഭാര്യ / ഭർത്താവ്, മക്കൾ, മരുമക്കൾ')] },
  memory: { page: 'family', name: 'ഓർമ്മദിനം', head: 'ഓർമ്മപ്പൂക്കൾ', keep: 365, when: 'ഓർമ്മദിവസം', wish: 'ആദരാഞ്ജലി', agree: 'ഈ വിവരം ശരിയാണ്. പ്രസിദ്ധീകരിക്കാൻ അടുത്ത ബന്ധുക്കൾക്ക് സമ്മതമാണ്.',
    fields: [['name', 'ആരുടെ ഓർമ്മയ്ക്ക്?', { most: 50, need: 1 }], ['place', 'നാട്', { most: 60 }], ['date', 'അന്തരിച്ച ദിവസം', { type: 'date', need: 1 }], words('ഓർമ്മക്കുറിപ്പ്', 'ഒന്നോ രണ്ടോ വരി.'), ['by', 'സ്മരണയോടെ', { most: 80, hint: 'ഉദാ: ഭാര്യ, മക്കൾ, കൊച്ചുമക്കൾ' }]] },
  room: { page: 'small', name: 'വാടകയ്ക്ക്', agree: 'ഉടമയോ ഉടമയുടെ അനുവാദമുള്ള ആളോ ആണ് ഞാൻ.',
    fields: [['title', 'തലക്കെട്ട്', { most: 50, need: 1, hint: 'ഉദാ: 2 മുറി വീട് വാടകയ്ക്ക്' }], ['price', 'മാസവാടക', { most: 30 }], ['place', 'സ്ഥലം', { most: 40, need: 1 }], words('വിവരണം', '', 200)] },
  job: { page: 'small', name: 'ജോലി', nophoto: 1, agree: 'ഈ ഒഴിവ് യഥാർഥമാണ്. ജോലിക്കായി ആരോടും പണം വാങ്ങില്ല.',
    fields: [['title', 'ജോലി', { most: 50, need: 1, hint: 'ഉദാ: ബേക്കറിയിൽ സെയിൽസ്' }], ['firm', 'സ്ഥാപനത്തിന്റെ പേര്', { most: 50, need: 1 }], ['price', 'ശമ്പളം', { most: 30 }], ['place', 'സ്ഥലം', { most: 40, need: 1 }], ['licence', 'eMigrate ലൈസൻസ് / പെർമിറ്റ് നമ്പർ', { most: 50, hint: 'വിദേശജോലിക്ക് നിർബന്ധം. പരസ്യത്തിൽ കാണിക്കും.' }], words('വിവരണം', 'യോഗ്യത, സമയം', 200)] },
  land: { page: 'small', name: 'സ്ഥലം, വീട് വിൽപന', agree: 'ഉടമയോ ഉടമയുടെ അനുവാദമുള്ള ആളോ ആണ് ഞാൻ. ഇത് ഫ്ലാറ്റ്, പ്ലോട്ട് പദ്ധതിയല്ല.',
    fields: [['title', 'തലക്കെട്ട്', { most: 50, need: 1, hint: 'ഉദാ: 10 സെന്റ് സ്ഥലം വിൽപനയ്ക്ക്' }], ['price', 'വില', { most: 30 }], ['place', 'സ്ഥലം', { most: 40, need: 1 }], words('വിവരണം', '', 200)] },
  vehicle: { page: 'small', name: 'വാഹനം', agree: 'വാഹനം എന്റെ പേരിലാണ്, അല്ലെങ്കിൽ വിൽക്കാൻ ഉടമയുടെ അനുവാദമുണ്ട്.',
    fields: [['title', 'വാഹനം', { most: 50, need: 1, hint: 'ഉദാ: Maruti Swift 2019' }], ['price', 'വില', { most: 30 }], ['place', 'സ്ഥലം', { most: 40, need: 1 }], words('വിവരണം', 'ഓടിയ ദൂരം, ഇന്ധനം, ഇൻഷുറൻസ്. വണ്ടി നമ്പർ വേണ്ട.', 200)] },
};
export const of = (page) => Object.entries(KINDS).filter(([, k]) => k.page === page);
export const DAYS = 7, WEEKS = [1, 2, 4], AHEAD = 60; // a family notice is in the paper for a week; the first day may be 60 days ahead
export const priceOf = (kind, prices) => prices?.[KINDS[kind].page === 'small' ? 'small' : kind] || 0;
// Whole years between two days: which anniversary it is.
export const years = (from, to) => Number(to.slice(0, 4)) - Number(from.slice(0, 4)) - (to.slice(5) < from.slice(5) ? 1 : 0);
