// The kinds of local problems, shared by the server and the pages.
export const KINDS = [['road', 'റോഡ്'], ['water', 'വെള്ളം'], ['power', 'വൈദ്യുതി'], ['waste', 'മാലിന്യം'], ['light', 'തെരുവുവിളക്ക്'], ['bus', 'യാത്രാസൗകര്യം'], ['other', 'മറ്റുള്ളവ']];
export const kindName = (id) => KINDS.find((k) => k[0] === id)?.[1] || '';
