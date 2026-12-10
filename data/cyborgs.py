# Ideología -> (pulso, color). Cada Cyborg: (nombre, ideología, joven/viejo, sexo, texto de Sabiduría, fase)
# Amazon=hembra, Meathead=macho. 'quote' = sin efecto (solo cita).
CYBORGS=[
 dict(id='meskhenet',name='Meskhenet the Midwife',ideo='freedom',sex='F',young=dict(img=21,quote='Be fruitful and prosper.'),old=dict(img=22,T='All Motherhood Rolls on Exodus succeed.',ph='D3')),
 dict(id='brokkr',name='Brokkr the Entrepreneur',ideo='freedom',sex='M',young=dict(img=23,quote='You call it this project foolhardy; I call it an adventurous investment.'),old=dict(img=24,T='He never suffers creative stress during research.',ph='D1')),
 dict(id='arduinna',name='Arduinna the Goo Whisperer',ideo='honor',sex='F',young=dict(img=25,quote='We should not fear Goo. We should respect it.'),old=dict(img=26,T='She can designate any Workcell Roll to create Goo (if undomesticated) and prevents Goo from eating a Blueprint.',ph='D3')),
 dict(id='confucius',name='Confucius the Scholastic',ideo='honor',sex='M',young=dict(img=27,quote="I've always found that what is new becomes old, and old, new."),old=dict(img=28,T='Perform librarian on any cards in the Market.',ph='D7 before Market Refresh')),
 dict(id='wophe',name='Wophe the Diplomat',ideo='unity',sex='F',young=dict(img=29,quote='With a ship so small, how could I not know.'),old=dict(img=30,T='She always wins an Election. Exodus has no archenemies.',ph=None)),
 dict(id='siddhartha',name='Siddhartha the Priest',ideo='unity',sex='M',young=dict(img=31,quote='In the journey of life, the destination is immaterial.'),old=dict(img=32,T="No Cyborgs onboard Exodus suffer Stress with a Cell roll of '6'.",ph='D3')),
 dict(id='nanshe',name='Nanshe the Mimarobe',ideo='individuality',sex='F',young=dict(img=33,quote='The fault is not in our stars, but in ourselves'),old=dict(img=34,T='May remove 2 Stress anywhere.',ph='End of D7')),
 dict(id='hanno',name='Hanno the Pilot',ideo='individuality',sex='M',young=dict(img=35,quote="One day I'll return to a place in the stars I never really left."),old=dict(img=36,T='Plus 2 to all Plasma Risk Rolls.',ph='D3 or D5')),
 dict(id='eris',name='Eris the Hacker',ideo='authority',sex='F',young=dict(img=None,T=None),old=dict(img=37,T='Assigning her to a task may assign any number of Avatars (any color) to that task.',ph='D1')),
 dict(id='long',name='Long the Bully',ideo='authority',sex='M',young=dict(img=38,quote="Don't worry, I'll take care of everything from here."),old=dict(img=39,T='Assigning him to Maintenance ejects a worker already there, who loses his task for the Dozyear.',ph='D1')),
 dict(id='pachamama',name='Pachamama the Ecologist',ideo='equality',sex='F',young=dict(img=40,quote='I will nurture what nature has given me.'),old=dict(img=86,T='She counts as 1 Domesticated Goo for Goldilocks right stuff.',ph=None)),
 dict(id='che',name='Che the Communist',ideo='equality',sex='M',young=dict(img=41,quote='I doubt that hoarding resources benefits the mission, friend.'),old=dict(img=42,T='Assigning him to a Tableau Card may move it to any empty Slot.',ph='D1')),
]

POSTHUMAN=[
 dict(id='ada',name='Ada the Posthuman',img=87,quote='How wonderful the secrets of the galaxy.'),
 dict(id='prometheus',name='Prometheus the Posthuman',img=88,quote='Life? Death? I have more pressing concerns.'),
]
POSTHUMAN_T='Carries the right stuff to make Troglodytes habitable. Can marry legally only during polygamy. If Commander, has the pawn regulation over all Avatars. Cyborg dice twinned, pick 1 value during Workcell or Goo rolls.'

# Leído de las placas (conteo automático de dados). Fertilidad (jóvenes, Edad 1-4): caras que tienen éxito.
FERTILITY={1:[1,2,3,4,5,6],2:[1,2,3,4],3:[1,2],4:[1]}
# Supervivencia (viejos, Edad 5-8). Igual en todas las placas salvo Pachamama (Edad 8: 1,2,3).
SURVIVE={5:[1,2,3,4,5,6],6:[1,2,3,4,5],7:[1,2,3,4],8:[1,2]}
SURVIVE_OVERRIDE={'pachamama':{8:[1,2,3]}}
# AVISO: las reglas (notas/09) dan un ejemplo "edad ajustada 7 sobrevive solo con 1,2,3"; la placa muestra 1-4. Revisar contra la FAQ.
