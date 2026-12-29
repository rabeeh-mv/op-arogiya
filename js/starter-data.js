
// Edit these shared lists to update permanent doctors and departments in every browser.
// Keep IDs unique and match each departmentId to a department ID.
// New doctor timings are left blank where not provided.

window.starterData = {
  "departments": [
    {
      "id": "op",
      "name": "ജനറൽ ഒ.പി"
    },
    {
      "id": "diabetes",
      "name": "പ്രമേഹരോഗ വിഭാഗം"
    },
    {
      "id": "med",
      "name": "ജനറൽ മെഡിസിൻ"
    },
    {
      "id": "pediatric",
      "name": "ശിശുരോഗ വിഭാഗം"
    },
    {
      "id": "ortho",
      "name": "അസ്ഥിരോഗ ശസ്ത്രക്രിയാ വിഭാഗം"
    },
    {
      "id": "ent",
      "name": "ഇ.എൻ.ടി വിഭാഗംം"
    },
    {
      "id": "pulmo",
      "name": "ശ്വാസകോശ രോഗ വിഭാഗം"
    },
    {
      "id": "gastro",
      "name": "ഗ്യാസ്ട്രോ സർജറി വിഭാഗം"
    },
    {
      "id": "derm",
      "name": "ത്വക്ക് രോഗ വിഭാഗം"
    },
    {
      "id": "psych",
      "name": "മനഃശാസ്ത്ര വിഭാഗം"
    },
    {
      "id": "dent",
      "name": "ദന്തചികിത്സാ വിഭാഗം"
    },
    {
      "id": "gyn",
      "name": "ഗൈനക്കോളജി"
    }
  ],

  "doctors": [
    // Existing doctors - retained without duplication
    {
      "id": "d1",
      "name": "ഡോ. ഗീത കെ",
      "qualification": "MBBS, DGO",
      "departmentId": "gyn",
      "start": "15:00",
      "end": "17:00"
    },
    {
      "id": "d2",
      "name": "ഡോ. മെൽവിൻ സി ആന്റോ",
      "qualification": "MBBS, MD General Medicine",
      "departmentId": "med",
      "start": "17:00",
      "end": "19:00"
    },
    {
      "id": "d3",
      "name": "ഡോ. മുഹമ്മദ് സാജിദ്",
      "qualification": "BDS, Chief Dental Surgeon",
      "departmentId": "dent",
      "start": "10:00",
      "end": "17:00"
    },
    {
      "id": "d4",
      "name": "ഡോ. ധീരജ് കെ രാജേന്ദ്രൻ",
      "qualification": "BDS",
      "departmentId": "dent",
      "start": "12:30",
      "end": "19:00"
    },
    // {
    //   "id": "d5",
    //   "name": "ഡോ. ഡെൽന എൽസ ടോം",
    //   "qualification": "MBBS, RMO",
    //   "departmentId": "op",
    //   "start": "08:00",
    //   "end": "20:00"
    // },
    {
      "id": "d6",
      "name": "ഡോ. സുരഭി ആർ നായർ",
      "qualification": "MBBS, RMO",
      "departmentId": "op",
      "start": "20:00",
      "end": "08:00"
    },

    // Newly added doctors from the poster
    {
      "id": "d7",
      "name": "ഡോ. സുജീഷ് ബി രാജ്",
      "qualification": "MBBS, Resident Medical Officer",
      "departmentId": "op",
      "start": "",
      "end": ""
    },
    {
      "id": "d8",
      "name": "ഡോ. മുഹമ്മദ് റാസിഫ്",
      "qualification": "MBBS, CCEBDM-PHFI",
      "departmentId": "diabetes",
      "start": "",
      "end": ""
    },
    {
      "id": "d9",
      "name": "ഡോ. അബൂബക്കർ സീഷാൻ",
      "qualification": "MBBS, MD, CCBDM, Consultant Physician and Diabetologist",
      "departmentId": "med",
      "start": "",
      "end": ""
    },
    {
      "id": "d10",
      "name": "ഡോ. നീതു ബേസിൽ",
      "qualification": "MBBS, MD, Consultant Pediatrician, Neonatologist",
      "departmentId": "pediatric",
      "start": "",
      "end": ""
    },
    {
      "id": "d11",
      "name": "ഡോ. നിർമൽ ജെറാൾഡ് ഫുർട്ടാഡോ",
      "qualification": "MBBS, M, Fellowship in Arthroscopic and Sports Injuries",
      "departmentId": "ortho",
      "start": "",
      "end": ""
    },
    {
      "id": "d12",
      "name": "ഡോ. വിവേക് വിശ്വംഭരൻ",
      "qualification": "MBBS, MS (Consultant, Otolaryngologist)",
      "departmentId": "ent",
      "start": "",
      "end": ""
    },
    {
      "id": "d13",
      "name": "ഡോ. മുഹ്ലിസ എം. എൽ.",
      "qualification": "MBBS, MD (Respiratory Medicine)",
      "departmentId": "pulmo",
      "start": "",
      "end": ""
    },
    {
      "id": "d14",
      "name": "ഡോ. രാമലിംഗം ടി.",
      "qualification": "MBBS, MS, DNB",
      "departmentId": "gastro",
      "start": "",
      "end": ""
    },
    {
      "id": "d15",
      "name": "ഡോ. നിമ്മി തോമസ്",
      "qualification": "MBBS, MD (Dermatology, Venereology and Leprosy Consultant)",
      "departmentId": "derm",
      "start": "",
      "end": ""
    },
    {
      "id": "d16",
      "name": "ഡോ. ശശിധരൻ",
      "qualification": "MBBS, DVD (Consultant Dermatologist)",
      "departmentId": "derm",
      "start": "",
      "end": ""
    },
    {
      "id": "d17",
      "name": "ഡോ. മജീദ് കെ. സി.",
      "qualification": "MSc, Psy, PGDPC, PhD, Counselling and Educational Psychology",
      "departmentId": "psych",
      "start": "",
      "end": ""
    },
    {
      "id": "d18",
      "name": "ഡോ. മോഹൻ കുമാർ",
      "qualification": "MBBS, MD, DCH",
      "departmentId": "pediatric",
      "start": "",
      "end": ""
    },
    {
      "id": "d19",
      "name": "ഡോ. റോഹൻ ശ്യാം",
      "qualification": "BDS",
      "departmentId": "dent",
      "start": "",
      "end": ""
    },
    {
      "id": "d20",
      "name": "ഡോ. ഉനൈസ്",
      "qualification": "MBBS, RMO",
      "departmentId": "op",
      "start": "",
      "end": ""
    },
    {
      "id": "d21",
      "name": "ഡോ. അനൂജ",
      "qualification": "BDS, MDS","(endodontist)",
      "departmentId": "dent",
      "start": "",
      "end": ""
    },
    {
      "id": "d22",
      "name": "ഡോ. പ്രദീപ്",
      "qualification": "BDS, MDS","(Surgeon)",
      "departmentId": "dent",
      "start": "",
      "end": ""
    },
  ]
};

