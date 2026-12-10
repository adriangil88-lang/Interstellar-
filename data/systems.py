# Sistemas estelares leídos del tablero. hazard: flare (anillo rojo rayado) | debris (anillo rosa) | None
# Cada sistema: lista de 'slots de agua' (ficha de agua compartida); cada slot lista los mundos que la comparten.
# tipos de mundo: gold_y (Goldilocks sol amarillo), gold_r (Goldilocks enana roja), carbon (enana marrón, troglodita de carbono),
#                 phoenix (enana blanca, troglodita fénix), icy (gigante gaseoso, luna helada troglodita)
SYSTEMS={
 "Luyten's Star":dict(hazard=None,slots=[[('gold_r',"GJ 273 b Super-Earth 2017")]]),
 'Procyon A/B':dict(hazard=None,slots=[[('gold_y','Procyon A Goldilocks'),('icy','Icy moon of Procyon A Jupiter')],[('phoenix','Procyon B phoenix')]]),
 'Keid':dict(hazard=None,slots=[[('gold_y','Goldilocks "Vulcan"')]]),
 '40 Eridani B/C':dict(hazard='flare',slots=[[('phoenix','40 Eridani C phoenix')],[('gold_r','40 Eridani B Goldilocks'),('icy','Icy moon of Eridani B Jupiter')]]),
 'Tau Ceti':dict(hazard='debris',slots=[[('gold_y','τ Ceti f Super-Earth 2012'),('icy','Icy moon of τ Ceti i Jupiter 2019?')]]),
 'YZ Ceti':dict(hazard='flare',slots=[[('gold_r','YZ Ceti d Earth 2017'),('icy','Icy moon of YZ Ceti i')]]),
 'Sirius A/B':dict(hazard=None,slots=[[('gold_y','Sirius A Goldilocks'),('icy','Icy moon of Sirius A b')],[('phoenix','Sirius B phoenix')]]),
 'Ran':dict(hazard='debris',slots=[[('gold_y','Ran Goldilocks'),('icy','Icy moon of "Ægir" Jupiter 2000?')]]),
 "Kapteyn's Star":dict(hazard=None,slots=[[('gold_r','Kapteyn b Super-Earth 2014')]]),
 'Proxima Centauri':dict(hazard='flare',slots=[[('gold_r','Proxima b Super-Earth 2016')]]),
 'Alpha Centauri A/B':dict(hazard=None,slots=[[('gold_y','α Centauri Goldilocks')]]),
 'Lacaille 9352':dict(hazard=None,slots=[[('gold_r','Lacaille c Super-Earth 2020')]]),
 'Luhman 16 A/B':dict(hazard=None,slots=[[('carbon','Luhman A carbon planet'),('icy','Icy moon of Luhman B')]]),
 'Epsilon Indi A':dict(hazard=None,slots=[[('gold_y','ε Indi A a Goldilocks'),('icy','Icy moon of ε Indi A b Super-Jupiter 2019')]]),
 'Epsilon Indi Ba/Bb':dict(hazard=None,slots=[[('carbon','ε Indi B a carbon planet'),('icy','Icy moon of ε Indi B b')]]),
 'Ross 154':dict(hazard='flare',slots=[[('gold_r','Ross 154 Goldilocks'),('icy','Icy moon of Ross 154 Jupiter')]]),
 "Luhman's Rogue Planet":dict(hazard=None,slots=[[('carbon','Luhman carbon planet')]]),
 "Barnard's Star":dict(hazard='flare',slots=[[('gold_r','Barnard b Super-Earth 2018')]]),
 '61 Cygni A/B':dict(hazard='flare',slots=[[('gold_y','61 Cygni A Goldilocks')],[('gold_y','61 Cygni B Goldilocks'),('icy','Icy moon of 61 Cygni B b 1996')]]),
 'Sol':dict(hazard=None,slots=[],fixed=[('earth','Earth',3),('icy','Icy moon of Saturn',0)]),
}
