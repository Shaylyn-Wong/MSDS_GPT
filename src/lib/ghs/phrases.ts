// GHS Rev.10 H-phrase and P-phrase lookup tables

export interface HPhrase {
  code: string;
  text: string;
  hazardClass: string;
  hazardCategory: string;
  pictograms: string[];
  signalWord: "DANGER" | "WARNING" | "NONE";
}

export interface PPhrase {
  code: string;
  text: string;
  type: "general" | "prevention" | "response" | "storage" | "disposal";
}

// ---------------------------------------------------------------------------
// H-phrases (GHS Rev.10 Annex 2)
// ---------------------------------------------------------------------------

export const H_PHRASES: Record<string, HPhrase> = {
  // --- Physical hazards (H200 series) ---
  H200: { code: "H200", text: "Unstable explosive", hazardClass: "Explosives", hazardCategory: "Unstable explosive", pictograms: ["GHS01"], signalWord: "DANGER" },
  H201: { code: "H201", text: "Explosive; mass explosion hazard", hazardClass: "Explosives", hazardCategory: "Division 1.1", pictograms: ["GHS01"], signalWord: "DANGER" },
  H202: { code: "H202", text: "Explosive; severe projection hazard", hazardClass: "Explosives", hazardCategory: "Division 1.2", pictograms: ["GHS01"], signalWord: "DANGER" },
  H203: { code: "H203", text: "Explosive; fire, blast or projection hazard", hazardClass: "Explosives", hazardCategory: "Division 1.3", pictograms: ["GHS01"], signalWord: "DANGER" },
  H204: { code: "H204", text: "Fire or projection hazard", hazardClass: "Explosives", hazardCategory: "Division 1.4", pictograms: ["GHS01"], signalWord: "WARNING" },
  H205: { code: "H205", text: "May mass explode in fire", hazardClass: "Explosives", hazardCategory: "Division 1.5", pictograms: [], signalWord: "DANGER" },
  H220: { code: "H220", text: "Extremely flammable gas", hazardClass: "Flammable gases", hazardCategory: "Category 1", pictograms: ["GHS02"], signalWord: "DANGER" },
  H221: { code: "H221", text: "Flammable gas", hazardClass: "Flammable gases", hazardCategory: "Category 2", pictograms: [], signalWord: "WARNING" },
  H222: { code: "H222", text: "Extremely flammable aerosol", hazardClass: "Aerosols", hazardCategory: "Category 1", pictograms: ["GHS02"], signalWord: "DANGER" },
  H223: { code: "H223", text: "Flammable aerosol", hazardClass: "Aerosols", hazardCategory: "Category 2", pictograms: ["GHS02"], signalWord: "WARNING" },
  H224: { code: "H224", text: "Extremely flammable liquid and vapour", hazardClass: "Flammable liquids", hazardCategory: "Category 1", pictograms: ["GHS02"], signalWord: "DANGER" },
  H225: { code: "H225", text: "Highly flammable liquid and vapour", hazardClass: "Flammable liquids", hazardCategory: "Category 2", pictograms: ["GHS02"], signalWord: "DANGER" },
  H226: { code: "H226", text: "Flammable liquid and vapour", hazardClass: "Flammable liquids", hazardCategory: "Category 3", pictograms: ["GHS02"], signalWord: "WARNING" },
  H227: { code: "H227", text: "Combustible liquid", hazardClass: "Flammable liquids", hazardCategory: "Category 4", pictograms: [], signalWord: "WARNING" },
  H228: { code: "H228", text: "Flammable solid", hazardClass: "Flammable solids", hazardCategory: "Category 1", pictograms: ["GHS02"], signalWord: "DANGER" },
  H229: { code: "H229", text: "Pressurized container: may burst if heated", hazardClass: "Aerosols", hazardCategory: "Category 1/2/3", pictograms: [], signalWord: "WARNING" },
  H230: { code: "H230", text: "May react explosively even in the absence of air", hazardClass: "Flammable gases", hazardCategory: "Category 1A (Chemically unstable gas A)", pictograms: [], signalWord: "DANGER" },
  H231: { code: "H231", text: "May react explosively even in the absence of air at elevated pressure and/or temperature", hazardClass: "Flammable gases", hazardCategory: "Category 1A (Chemically unstable gas B)", pictograms: [], signalWord: "DANGER" },
  H240: { code: "H240", text: "Heating may cause an explosion", hazardClass: "Self-reactive substances and mixtures", hazardCategory: "Type A", pictograms: ["GHS01"], signalWord: "DANGER" },
  H241: { code: "H241", text: "Heating may cause a fire or explosion", hazardClass: "Self-reactive substances and mixtures", hazardCategory: "Type B", pictograms: ["GHS01", "GHS02"], signalWord: "DANGER" },
  H242: { code: "H242", text: "Heating may cause a fire", hazardClass: "Self-reactive substances and mixtures", hazardCategory: "Type C/D", pictograms: ["GHS02"], signalWord: "DANGER" },
  H250: { code: "H250", text: "Catches fire spontaneously if exposed to air", hazardClass: "Pyrophoric liquids/solids", hazardCategory: "Category 1", pictograms: ["GHS02"], signalWord: "DANGER" },
  H251: { code: "H251", text: "Self-heating; may catch fire", hazardClass: "Self-heating substances and mixtures", hazardCategory: "Category 1", pictograms: ["GHS02"], signalWord: "DANGER" },
  H252: { code: "H252", text: "Self-heating in large quantities; may catch fire", hazardClass: "Self-heating substances and mixtures", hazardCategory: "Category 2", pictograms: ["GHS02"], signalWord: "WARNING" },
  H260: { code: "H260", text: "In contact with water releases flammable gases which may ignite spontaneously", hazardClass: "Substances and mixtures which, in contact with water, emit flammable gases", hazardCategory: "Category 1", pictograms: ["GHS02"], signalWord: "DANGER" },
  H261: { code: "H261", text: "In contact with water releases flammable gas", hazardClass: "Substances and mixtures which, in contact with water, emit flammable gases", hazardCategory: "Category 2", pictograms: ["GHS02"], signalWord: "DANGER" },
  H270: { code: "H270", text: "May cause or intensify fire; oxidizer", hazardClass: "Oxidizing gases", hazardCategory: "Category 1", pictograms: ["GHS03"], signalWord: "DANGER" },
  H271: { code: "H271", text: "May cause fire or explosion; strong oxidizer", hazardClass: "Oxidizing liquids/solids", hazardCategory: "Category 1", pictograms: ["GHS03"], signalWord: "DANGER" },
  H272: { code: "H272", text: "May intensify fire; oxidizer", hazardClass: "Oxidizing liquids/solids", hazardCategory: "Category 2/3", pictograms: ["GHS03"], signalWord: "DANGER" },
  H280: { code: "H280", text: "Contains gas under pressure; may explode if heated", hazardClass: "Gases under pressure", hazardCategory: "Compressed/Liquefied/Dissolved gas", pictograms: ["GHS04"], signalWord: "WARNING" },
  H281: { code: "H281", text: "Contains refrigerated gas; may cause cryogenic burns or injury", hazardClass: "Gases under pressure", hazardCategory: "Refrigerated liquefied gas", pictograms: ["GHS04"], signalWord: "WARNING" },
  H290: { code: "H290", text: "May be corrosive to metals", hazardClass: "Corrosive to metals", hazardCategory: "Category 1", pictograms: ["GHS05"], signalWord: "WARNING" },

  // --- Health hazards (H300 series) ---
  H300: { code: "H300", text: "Fatal if swallowed", hazardClass: "Acute toxicity (oral)", hazardCategory: "Category 1/2", pictograms: ["GHS06"], signalWord: "DANGER" },
  H301: { code: "H301", text: "Toxic if swallowed", hazardClass: "Acute toxicity (oral)", hazardCategory: "Category 3", pictograms: ["GHS06"], signalWord: "DANGER" },
  H302: { code: "H302", text: "Harmful if swallowed", hazardClass: "Acute toxicity (oral)", hazardCategory: "Category 4", pictograms: ["GHS07"], signalWord: "WARNING" },
  H303: { code: "H303", text: "May be harmful if swallowed", hazardClass: "Acute toxicity (oral)", hazardCategory: "Category 5", pictograms: [], signalWord: "WARNING" },
  H304: { code: "H304", text: "May be fatal if swallowed and enters airways", hazardClass: "Aspiration hazard", hazardCategory: "Category 1", pictograms: ["GHS08"], signalWord: "DANGER" },
  H305: { code: "H305", text: "May be harmful if swallowed and enters airways", hazardClass: "Aspiration hazard", hazardCategory: "Category 2", pictograms: [], signalWord: "WARNING" },
  H310: { code: "H310", text: "Fatal in contact with skin", hazardClass: "Acute toxicity (dermal)", hazardCategory: "Category 1/2", pictograms: ["GHS06"], signalWord: "DANGER" },
  H311: { code: "H311", text: "Toxic in contact with skin", hazardClass: "Acute toxicity (dermal)", hazardCategory: "Category 3", pictograms: ["GHS06"], signalWord: "DANGER" },
  H312: { code: "H312", text: "Harmful in contact with skin", hazardClass: "Acute toxicity (dermal)", hazardCategory: "Category 4", pictograms: ["GHS07"], signalWord: "WARNING" },
  H313: { code: "H313", text: "May be harmful in contact with skin", hazardClass: "Acute toxicity (dermal)", hazardCategory: "Category 5", pictograms: [], signalWord: "WARNING" },
  H314: { code: "H314", text: "Causes severe skin burns and eye damage", hazardClass: "Skin corrosion", hazardCategory: "Category 1/1A/1B/1C", pictograms: ["GHS05"], signalWord: "DANGER" },
  H315: { code: "H315", text: "Causes skin irritation", hazardClass: "Skin irritation", hazardCategory: "Category 2", pictograms: ["GHS07"], signalWord: "WARNING" },
  H316: { code: "H316", text: "Causes mild skin irritation", hazardClass: "Skin irritation", hazardCategory: "Category 3", pictograms: [], signalWord: "NONE" },
  H317: { code: "H317", text: "May cause an allergic skin reaction", hazardClass: "Skin sensitization", hazardCategory: "Category 1/1A/1B", pictograms: ["GHS07"], signalWord: "WARNING" },
  H318: { code: "H318", text: "Causes serious eye damage", hazardClass: "Serious eye damage", hazardCategory: "Category 1", pictograms: ["GHS05"], signalWord: "DANGER" },
  H319: { code: "H319", text: "Causes serious eye irritation", hazardClass: "Eye irritation", hazardCategory: "Category 2A", pictograms: ["GHS07"], signalWord: "WARNING" },
  H320: { code: "H320", text: "Causes eye irritation", hazardClass: "Eye irritation", hazardCategory: "Category 2B", pictograms: [], signalWord: "WARNING" },
  H330: { code: "H330", text: "Fatal if inhaled", hazardClass: "Acute toxicity (inhalation)", hazardCategory: "Category 1/2", pictograms: ["GHS06"], signalWord: "DANGER" },
  H331: { code: "H331", text: "Toxic if inhaled", hazardClass: "Acute toxicity (inhalation)", hazardCategory: "Category 3", pictograms: ["GHS06"], signalWord: "DANGER" },
  H332: { code: "H332", text: "Harmful if inhaled", hazardClass: "Acute toxicity (inhalation)", hazardCategory: "Category 4", pictograms: ["GHS07"], signalWord: "WARNING" },
  H333: { code: "H333", text: "May be harmful if inhaled", hazardClass: "Acute toxicity (inhalation)", hazardCategory: "Category 5", pictograms: [], signalWord: "WARNING" },
  H334: { code: "H334", text: "May cause allergy or asthma symptoms or breathing difficulties if inhaled", hazardClass: "Respiratory sensitization", hazardCategory: "Category 1/1A/1B", pictograms: ["GHS08"], signalWord: "DANGER" },
  H335: { code: "H335", text: "May cause respiratory irritation", hazardClass: "Specific target organ toxicity — single exposure", hazardCategory: "Category 3 (respiratory)", pictograms: ["GHS07"], signalWord: "WARNING" },
  H336: { code: "H336", text: "May cause drowsiness or dizziness", hazardClass: "Specific target organ toxicity — single exposure", hazardCategory: "Category 3 (narcotic)", pictograms: ["GHS07"], signalWord: "WARNING" },
  H340: { code: "H340", text: "May cause genetic defects", hazardClass: "Germ cell mutagenicity", hazardCategory: "Category 1A/1B", pictograms: ["GHS08"], signalWord: "DANGER" },
  H341: { code: "H341", text: "Suspected of causing genetic defects", hazardClass: "Germ cell mutagenicity", hazardCategory: "Category 2", pictograms: ["GHS08"], signalWord: "WARNING" },
  H350: { code: "H350", text: "May cause cancer", hazardClass: "Carcinogenicity", hazardCategory: "Category 1A/1B", pictograms: ["GHS08"], signalWord: "DANGER" },
  H351: { code: "H351", text: "Suspected of causing cancer", hazardClass: "Carcinogenicity", hazardCategory: "Category 2", pictograms: ["GHS08"], signalWord: "WARNING" },
  H360: { code: "H360", text: "May damage fertility or the unborn child", hazardClass: "Reproductive toxicity", hazardCategory: "Category 1A/1B", pictograms: ["GHS08"], signalWord: "DANGER" },
  H361: { code: "H361", text: "Suspected of damaging fertility or the unborn child", hazardClass: "Reproductive toxicity", hazardCategory: "Category 2", pictograms: ["GHS08"], signalWord: "WARNING" },
  H362: { code: "H362", text: "May cause harm to breast-fed children", hazardClass: "Reproductive toxicity", hazardCategory: "Additional category (lactation)", pictograms: [], signalWord: "NONE" },
  H370: { code: "H370", text: "Causes damage to organs", hazardClass: "Specific target organ toxicity — single exposure", hazardCategory: "Category 1", pictograms: ["GHS08"], signalWord: "DANGER" },
  H371: { code: "H371", text: "May cause damage to organs", hazardClass: "Specific target organ toxicity — single exposure", hazardCategory: "Category 2", pictograms: ["GHS08"], signalWord: "WARNING" },
  H372: { code: "H372", text: "Causes damage to organs through prolonged or repeated exposure", hazardClass: "Specific target organ toxicity — repeated exposure", hazardCategory: "Category 1", pictograms: ["GHS08"], signalWord: "DANGER" },
  H373: { code: "H373", text: "May cause damage to organs through prolonged or repeated exposure", hazardClass: "Specific target organ toxicity — repeated exposure", hazardCategory: "Category 2", pictograms: ["GHS08"], signalWord: "WARNING" },

  // --- Environmental hazards (H400 series) ---
  H400: { code: "H400", text: "Very toxic to aquatic life", hazardClass: "Hazardous to the aquatic environment", hazardCategory: "Acute Category 1", pictograms: ["GHS09"], signalWord: "WARNING" },
  H401: { code: "H401", text: "Toxic to aquatic life", hazardClass: "Hazardous to the aquatic environment", hazardCategory: "Acute Category 2", pictograms: [], signalWord: "NONE" },
  H402: { code: "H402", text: "Harmful to aquatic life", hazardClass: "Hazardous to the aquatic environment", hazardCategory: "Acute Category 3", pictograms: [], signalWord: "NONE" },
  H410: { code: "H410", text: "Very toxic to aquatic life with long lasting effects", hazardClass: "Hazardous to the aquatic environment", hazardCategory: "Chronic Category 1", pictograms: ["GHS09"], signalWord: "WARNING" },
  H411: { code: "H411", text: "Toxic to aquatic life with long lasting effects", hazardClass: "Hazardous to the aquatic environment", hazardCategory: "Chronic Category 2", pictograms: [], signalWord: "NONE" },
  H412: { code: "H412", text: "Harmful to aquatic life with long lasting effects", hazardClass: "Hazardous to the aquatic environment", hazardCategory: "Chronic Category 3", pictograms: [], signalWord: "NONE" },
  H413: { code: "H413", text: "May cause long lasting harmful effects to aquatic life", hazardClass: "Hazardous to the aquatic environment", hazardCategory: "Chronic Category 4", pictograms: [], signalWord: "NONE" },
  H420: { code: "H420", text: "Harms public health and the environment by destroying ozone in the upper atmosphere", hazardClass: "Hazardous to the ozone layer", hazardCategory: "Category 1", pictograms: ["GHS07"], signalWord: "WARNING" },
};

// ---------------------------------------------------------------------------
// P-phrases (GHS Rev.10 Annex 3)
// ---------------------------------------------------------------------------

export const P_PHRASES: Record<string, PPhrase> = {
  // --- General (P100 series) ---
  P101: { code: "P101", text: "If medical advice is needed, have product container or label at hand", type: "general" },
  P102: { code: "P102", text: "Keep out of reach of children", type: "general" },
  P103: { code: "P103", text: "Read carefully and follow all instructions", type: "general" },

  // --- Prevention (P200 series) ---
  P201: { code: "P201", text: "Obtain special instructions before use", type: "prevention" },
  P202: { code: "P202", text: "Do not handle until all safety precautions have been read and understood", type: "prevention" },
  P210: { code: "P210", text: "Keep away from heat, hot surfaces, sparks, open flames and other ignition sources. No smoking", type: "prevention" },
  P211: { code: "P211", text: "Do not spray on an open flame or other ignition source", type: "prevention" },
  P220: { code: "P220", text: "Keep away from clothing and other combustible materials", type: "prevention" },
  P221: { code: "P221", text: "Take any precaution to avoid mixing with combustibles", type: "prevention" },
  P222: { code: "P222", text: "Do not allow contact with air", type: "prevention" },
  P223: { code: "P223", text: "Do not allow contact with water", type: "prevention" },
  P230: { code: "P230", text: "Keep wetted with…", type: "prevention" },
  P231: { code: "P231", text: "Handle and store contents under inert gas/…", type: "prevention" },
  P232: { code: "P232", text: "Protect from moisture", type: "prevention" },
  P233: { code: "P233", text: "Keep container tightly closed", type: "prevention" },
  P234: { code: "P234", text: "Keep only in original packaging", type: "prevention" },
  P235: { code: "P235", text: "Keep cool", type: "prevention" },
  P240: { code: "P240", text: "Ground and bond container and receiving equipment", type: "prevention" },
  P241: { code: "P241", text: "Use explosion-proof [electrical/ventilating/lighting/…] equipment", type: "prevention" },
  P242: { code: "P242", text: "Use non-sparking tools", type: "prevention" },
  P243: { code: "P243", text: "Take action to prevent static discharges", type: "prevention" },
  P244: { code: "P244", text: "Keep valves and fittings free from oil and grease", type: "prevention" },
  P250: { code: "P250", text: "Do not subject to grinding/shock/friction/…", type: "prevention" },
  P251: { code: "P251", text: "Do not pierce or burn, even after use", type: "prevention" },
  P260: { code: "P260", text: "Do not breathe dust/fume/gas/mist/vapours/spray", type: "prevention" },
  P261: { code: "P261", text: "Avoid breathing dust/fume/gas/mist/vapours/spray", type: "prevention" },
  P262: { code: "P262", text: "Do not get in eyes, on skin, or on clothing", type: "prevention" },
  P263: { code: "P263", text: "Avoid contact during pregnancy and while nursing", type: "prevention" },
  P264: { code: "P264", text: "Wash hands thoroughly after handling", type: "prevention" },
  P270: { code: "P270", text: "Do not eat, drink or smoke when using this product", type: "prevention" },
  P271: { code: "P271", text: "Use only outdoors or in a well-ventilated area", type: "prevention" },
  P272: { code: "P272", text: "Contaminated work clothing should not be allowed out of the workplace", type: "prevention" },
  P273: { code: "P273", text: "Avoid release to the environment", type: "prevention" },
  P280: { code: "P280", text: "Wear protective gloves/protective clothing/eye protection/face protection", type: "prevention" },
  P282: { code: "P282", text: "Wear cold insulating gloves and either face shield or eye protection", type: "prevention" },
  P283: { code: "P283", text: "Wear fire resistant or flame retardant clothing", type: "prevention" },
  P284: { code: "P284", text: "In case of inadequate ventilation wear respiratory protection", type: "prevention" },
  P285: { code: "P285", text: "In case of inadequate ventilation wear respiratory protection", type: "prevention" },

  // --- Response (P300 series) ---
  P301: { code: "P301", text: "IF SWALLOWED:", type: "response" },
  P302: { code: "P302", text: "IF ON SKIN:", type: "response" },
  P303: { code: "P303", text: "IF ON SKIN (or hair):", type: "response" },
  P304: { code: "P304", text: "IF INHALED:", type: "response" },
  P305: { code: "P305", text: "IF IN EYES:", type: "response" },
  P306: { code: "P306", text: "IF ON CLOTHING:", type: "response" },
  P308: { code: "P308", text: "IF exposed or concerned:", type: "response" },
  P310: { code: "P310", text: "Immediately call a POISON CENTER/doctor", type: "response" },
  P311: { code: "P311", text: "Call a POISON CENTER/doctor", type: "response" },
  P312: { code: "P312", text: "Call a POISON CENTER/doctor if you feel unwell", type: "response" },
  P313: { code: "P313", text: "Get medical advice/attention", type: "response" },
  P314: { code: "P314", text: "Get medical advice/attention if you feel unwell", type: "response" },
  P315: { code: "P315", text: "Get immediate medical advice/attention", type: "response" },
  P320: { code: "P320", text: "Specific treatment is urgent (see supplemental first aid instructions on this label)", type: "response" },
  P321: { code: "P321", text: "Specific treatment (see supplemental first aid instructions on this label)", type: "response" },
  P330: { code: "P330", text: "Rinse mouth", type: "response" },
  P331: { code: "P331", text: "Do NOT induce vomiting", type: "response" },
  P332: { code: "P332", text: "If skin irritation occurs:", type: "response" },
  P333: { code: "P333", text: "If skin irritation or rash occurs:", type: "response" },
  P334: { code: "P334", text: "Immerse in cool water or wrap in wet bandages", type: "response" },
  P335: { code: "P335", text: "Brush off loose particles from skin", type: "response" },
  P336: { code: "P336", text: "Thaw frosted parts with lukewarm water. Do not rub affected area", type: "response" },
  P337: { code: "P337", text: "If eye irritation persists:", type: "response" },
  P338: { code: "P338", text: "Remove contact lenses, if present and easy to do. Continue rinsing", type: "response" },
  P340: { code: "P340", text: "Remove person to fresh air and keep comfortable for breathing", type: "response" },
  P342: { code: "P342", text: "If experiencing respiratory symptoms:", type: "response" },
  P351: { code: "P351", text: "Rinse cautiously with water for several minutes", type: "response" },
  P352: { code: "P352", text: "Wash with plenty of water", type: "response" },
  P353: { code: "P353", text: "Rinse skin with water or shower", type: "response" },
  P360: { code: "P360", text: "Rinse immediately contaminated clothing and skin with plenty of water before removing clothing", type: "response" },
  P361: { code: "P361", text: "Take off immediately all contaminated clothing", type: "response" },
  P362: { code: "P362", text: "Take off contaminated clothing", type: "response" },
  P363: { code: "P363", text: "Wash contaminated clothing before reuse", type: "response" },
  P364: { code: "P364", text: "And wash it before reuse", type: "response" },
  P370: { code: "P370", text: "In case of fire:", type: "response" },
  P371: { code: "P371", text: "In case of major fire and large quantities:", type: "response" },
  P372: { code: "P372", text: "Explosion risk", type: "response" },
  P373: { code: "P373", text: "DO NOT fight fire when fire reaches explosives", type: "response" },
  P374: { code: "P374", text: "Fight fire with normal precautions from a reasonable distance", type: "response" },
  P375: { code: "P375", text: "Fight fire remotely due to the risk of explosion", type: "response" },
  P376: { code: "P376", text: "Stop leak if safe to do so", type: "response" },
  P377: { code: "P377", text: "Leaking gas fire: Do not extinguish, unless leak can be stopped safely", type: "response" },
  P378: { code: "P378", text: "Use … to extinguish", type: "response" },
  P380: { code: "P380", text: "Evacuate area", type: "response" },
  P381: { code: "P381", text: "In case of leakage, eliminate all ignition sources", type: "response" },
  P390: { code: "P390", text: "Absorb spillage to prevent material damage", type: "response" },
  P391: { code: "P391", text: "Collect spillage", type: "response" },

  // --- Storage (P400 series) ---
  P401: { code: "P401", text: "Store in accordance with…", type: "storage" },
  P402: { code: "P402", text: "Store in a dry place", type: "storage" },
  P403: { code: "P403", text: "Store in a well-ventilated place", type: "storage" },
  P404: { code: "P404", text: "Store in a closed container", type: "storage" },
  P405: { code: "P405", text: "Store locked up", type: "storage" },
  P406: { code: "P406", text: "Store in a corrosion resistant container with a resistant inner liner", type: "storage" },
  P407: { code: "P407", text: "Maintain air gap between stacks or pallets", type: "storage" },
  P410: { code: "P410", text: "Protect from sunlight", type: "storage" },
  P411: { code: "P411", text: "Store at temperatures not exceeding …°C/…°F", type: "storage" },
  P412: { code: "P412", text: "Do not expose to temperatures exceeding 50°C/122°F", type: "storage" },
  P413: { code: "P413", text: "Store bulk masses greater than … kg/… lbs at temperatures not exceeding …°C/…°F", type: "storage" },
  P420: { code: "P420", text: "Store separately", type: "storage" },

  // --- Disposal (P500 series) ---
  P501: { code: "P501", text: "Dispose of contents/container to an approved waste disposal plant", type: "disposal" },
  P502: { code: "P502", text: "Refer to manufacturer or supplier for information on recovery or recycling", type: "disposal" },
  P503: { code: "P503", text: "Refer to manufacturer/supplier/… for information on disposal/recovery/recycling", type: "disposal" },
};

// ---------------------------------------------------------------------------
// H-code to recommended P-codes mapping (GHS Rev.10)
// ---------------------------------------------------------------------------

export const H_TO_P_MAP: Record<string, string[]> = {
  // Explosives
  H200: ["P201", "P202", "P281", "P372", "P373", "P380", "P501"],
  H201: ["P210", "P230", "P234", "P240", "P250", "P280", "P370", "P372", "P373", "P380", "P501"],
  H202: ["P210", "P230", "P234", "P240", "P250", "P280", "P370", "P372", "P373", "P380", "P501"],
  H203: ["P210", "P230", "P234", "P240", "P250", "P280", "P370", "P372", "P373", "P380", "P501"],
  H204: ["P210", "P234", "P240", "P250", "P280", "P370", "P372", "P373", "P380", "P501"],
  H205: ["P210", "P230", "P234", "P240", "P250", "P280", "P370", "P372", "P373", "P380", "P501"],

  // Flammable gases
  H220: ["P210", "P377", "P381", "P403"],
  H221: ["P210", "P377", "P381", "P403"],

  // Aerosols
  H222: ["P210", "P211", "P251", "P410", "P412"],
  H223: ["P210", "P211", "P251", "P410", "P412"],
  H229: ["P210", "P251", "P410", "P412"],

  // Flammable liquids
  H224: ["P210", "P233", "P240", "P241", "P242", "P243", "P280", "P303", "P361", "P353", "P370", "P378", "P403", "P235", "P501"],
  H225: ["P210", "P233", "P240", "P241", "P242", "P243", "P280", "P303", "P361", "P353", "P370", "P378", "P403", "P235", "P501"],
  H226: ["P210", "P233", "P240", "P241", "P242", "P243", "P280", "P303", "P361", "P353", "P370", "P378", "P403", "P235", "P501"],
  H227: ["P210", "P280", "P370", "P378", "P501"],

  // Flammable solids
  H228: ["P210", "P240", "P241", "P280", "P370", "P378"],

  // Self-reactive
  H240: ["P210", "P234", "P235", "P240", "P280", "P370", "P372", "P373", "P380", "P420", "P501"],
  H241: ["P210", "P234", "P235", "P240", "P280", "P370", "P378", "P420", "P501"],
  H242: ["P210", "P234", "P235", "P240", "P280", "P370", "P378", "P420", "P501"],

  // Pyrophoric
  H250: ["P210", "P222", "P231", "P280", "P302", "P334", "P370", "P378"],

  // Self-heating
  H251: ["P235", "P280", "P407", "P413", "P420"],
  H252: ["P235", "P280", "P407", "P413", "P420"],

  // Water-reactive
  H260: ["P223", "P231", "P232", "P280", "P335", "P334", "P370", "P378", "P402", "P404"],
  H261: ["P223", "P231", "P232", "P280", "P335", "P334", "P370", "P378", "P402", "P404"],

  // Oxidizers
  H270: ["P220", "P244", "P370", "P376", "P403"],
  H271: ["P210", "P220", "P221", "P280", "P283", "P306", "P360", "P371", "P375", "P370", "P378", "P420", "P501"],
  H272: ["P210", "P220", "P221", "P280", "P370", "P378", "P501"],

  // Gases under pressure
  H280: ["P410", "P403"],
  H281: ["P282", "P336", "P315", "P403"],

  // Corrosive to metals
  H290: ["P234", "P390", "P406"],

  // Acute toxicity — oral
  H300: ["P264", "P270", "P301", "P310", "P321", "P330", "P405", "P501"],
  H301: ["P264", "P270", "P301", "P310", "P321", "P330", "P405", "P501"],
  H302: ["P264", "P270", "P301", "P312", "P330", "P501"],
  H303: ["P312"],

  // Aspiration
  H304: ["P301", "P310", "P331", "P405", "P501"],
  H305: ["P301", "P312", "P331"],

  // Acute toxicity — dermal
  H310: ["P262", "P264", "P270", "P280", "P302", "P352", "P310", "P321", "P361", "P364", "P405", "P501"],
  H311: ["P280", "P302", "P352", "P312", "P321", "P361", "P364", "P405", "P501"],
  H312: ["P280", "P302", "P352", "P312", "P321", "P362", "P364"],
  H313: ["P312"],

  // Skin corrosion/irritation
  H314: ["P260", "P264", "P280", "P301", "P330", "P331", "P303", "P361", "P353", "P363", "P304", "P340", "P310", "P321", "P305", "P351", "P338", "P405", "P501"],
  H315: ["P264", "P280", "P302", "P352", "P321", "P332", "P313", "P362", "P364"],
  H316: [],

  // Skin sensitization
  H317: ["P261", "P272", "P280", "P302", "P352", "P333", "P313", "P321", "P363", "P501"],

  // Eye damage/irritation
  H318: ["P280", "P305", "P351", "P338", "P310"],
  H319: ["P264", "P280", "P305", "P351", "P338", "P337", "P313"],
  H320: ["P264", "P305", "P351", "P338", "P337", "P313"],

  // Acute toxicity — inhalation
  H330: ["P260", "P271", "P284", "P304", "P340", "P310", "P320", "P403", "P233", "P405", "P501"],
  H331: ["P261", "P271", "P304", "P340", "P311", "P321", "P403", "P233", "P405", "P501"],
  H332: ["P261", "P271", "P304", "P340", "P312"],
  H333: ["P304", "P312"],

  // Respiratory sensitization
  H334: ["P261", "P284", "P304", "P340", "P342", "P311"],

  // STOT SE Cat 3
  H335: ["P261", "P271", "P304", "P340", "P312", "P403", "P233", "P405", "P501"],
  H336: ["P261", "P271", "P304", "P340", "P312", "P403", "P233", "P405", "P501"],

  // Mutagenicity
  H340: ["P201", "P202", "P280", "P308", "P313", "P405", "P501"],
  H341: ["P201", "P202", "P280", "P308", "P313", "P405", "P501"],

  // Carcinogenicity
  H350: ["P201", "P202", "P280", "P308", "P313", "P405", "P501"],
  H351: ["P201", "P202", "P280", "P308", "P313", "P405", "P501"],

  // Reproductive toxicity
  H360: ["P201", "P202", "P280", "P308", "P313", "P405", "P501"],
  H361: ["P201", "P202", "P280", "P308", "P313", "P405", "P501"],
  H362: ["P201", "P260", "P263", "P264", "P270"],

  // STOT SE/RE
  H370: ["P260", "P264", "P270", "P307", "P311", "P321", "P405", "P501"],
  H371: ["P260", "P264", "P270", "P309", "P311", "P405", "P501"],
  H372: ["P260", "P264", "P270", "P314", "P501"],
  H373: ["P260", "P314", "P501"],

  // Aquatic hazards
  H400: ["P273", "P391", "P501"],
  H401: ["P273", "P501"],
  H402: ["P273", "P501"],
  H410: ["P273", "P391", "P501"],
  H411: ["P273", "P391", "P501"],
  H412: ["P273", "P501"],
  H413: ["P501"],

  // Ozone
  H420: ["P502"],
};

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

export function getHPhrase(code: string): HPhrase | undefined {
  return H_PHRASES[code];
}

export function getPPhrase(code: string): PPhrase | undefined {
  return P_PHRASES[code];
}

export function getPPhrasesForHCode(hCode: string): PPhrase[] {
  const pCodes = H_TO_P_MAP[hCode] ?? [];
  return pCodes
    .map((code) => P_PHRASES[code])
    .filter((p): p is PPhrase => p !== undefined);
}

export function getAllHPhrases(): HPhrase[] {
  return Object.values(H_PHRASES);
}

export function getAllPPhrases(): PPhrase[] {
  return Object.values(P_PHRASES);
}
