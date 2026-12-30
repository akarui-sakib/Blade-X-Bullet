"""Original angular display lettering for the shrine interface. Requires fontTools."""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from math import hypot
from pathlib import Path
# Skeletons on a 10 by 14 em grid, y up.
paths={
'A':'00 5E A0,23 83','B':'00 0E 8E AC A9 87 07,87 A5 A2 80 00','C':'AD 9E 2E 0C 02 20 90 A1','D':'00 0E 7E AB A3 70 00','E':'AE 0E 03 30 A0,07 87','F':'00 0E AE,07 87','G':'AD 9E 2E 0C 02 20 A0 A6 66','H':'00 0E,A0 AE,07 A7','I':'0E 6E,3E 30,00 60','J':'3E AE,8E 83 50 20 02','K':'00 0E,05 AE,47 A0','L':'0E 03 30 A0','M':'00 0E 68 CE C0','N':'00 0E A0 AE','O':'20 02 0C 2E 8E AC A2 80 20','P':'00 0E 8E AC A8 86 06','Q':'20 02 0C 2E 8E AC A2 80 20,64 B0','R':'00 0E 8E AC A9 87 07,57 A0','S':'AD 9E 2E 0C 09 27 87 A5 A2 80 00','T':'0E AE,5E 50','U':'0E 03 30 70 A3 AE','V':'0E 50 AE','W':'0E 30 66 90 CE','X':'0E A0,00 AE','Y':'0E 57 AE,57 50','Z':'0E AE 00 A0',
'0':'20 02 0C 2E 7E 9C 92 70 20','1':'0B 4E 40,00 80','2':'0B 3E 8E AC A9 05 00 A0','3':'0E 8E AC A9 87 37,87 A5 A2 80 00','4':'8E 80,5E 05 A5','5':'AE 0E 07 87 A5 A2 80 00','6':'9E 3E 0B 02 20 80 A2 A5 87 07','7':'0E AE 30','8':'27 09 0C 2E 8E AC A9 87 27 05 02 20 80 A2 A5 87','9':'10 70 A3 AC 8E 2E 0C 09 27 A7',
'/':'00 8E','+':'06 86,42 4A','-':'06 86',':':'01 02,09 0A','.':'00 01',',':'00 12','!':'00 01,05 0E','?':'0C 2E 7E 9C 99 55,50 51','·':'06 07','×':'02 8A,0A 82','|':'00 0E','&':'B0 09 0C 2E 5E 7C 79 02 20 60 A7',"'":'0B 0E','(':'30 03 0B 3E',')':'00 33 3B 0E','[':'4E 0E 00 40',']':'0E 4E 40 00','…':'00 01,50 51,A0 A1','%':'00 BE,0C 0B,B3 B2'}
glyphs={};metrics={};cmap={}
def polygon(points):
 if sum(x*y1-y*x1 for (x,y),(x1,y1) in zip(points,points[1:]+points[:1]))>0: points=points[::-1]
 pen.moveTo(points[0])
 for p in points[1:]:pen.lineTo(p)
 pen.closePath()
for char,strokes in [('',''),(' ','')]+list(paths.items()):
 name='u%04X'%ord(char) if char else '.notdef'
 pen=TTGlyphPen(None)
 w=0
 for path in strokes.split(',') if strokes else []:
  coords=[(int(a,16)*46+100,int(b,16)*49+62) for a,b in path.split()]
  w=max(w,max(x for x,y in coords))
  for (x,y),(u,v) in zip(coords,coords[1:]):
   l=hypot(u-x,v-y);dx=(u-x)/l;dy=(v-y)/l;r=73 if dx==0 else 66
   polygon([(round(a+dx*t-dy*s),round(b+dy*t+dx*s)) for a,b,t,s in [(x,y,-46,-r),(x,y,-46,r),(u,v,46,r),(u,v,46,-r)]])
 if char=='A':polygon([(40,620),(286,620),(302,538),(104,538)])
 if char in 'BELFKPRD' and char:polygon([(38,162),(39,0),(-10,-52),(116,-22),(150,52)])
 if char in ['T','E','F','Z','L']:polygon([(w,120 if char=='L' else 804),(w+96,120 if char=='L' else 804),(w+38,8 if char=='L' else 690)])
 glyph=pen.glyph()
 if strokes:
  glyph.recalcBounds(None);metrics[name]=(glyph.xMax-glyph.xMin+70,35)
 else:metrics[name]=(330,0)
 glyphs[name]=glyph
 if char:
  cmap[ord(char)]=name
  if char.isalpha():cmap[ord(char.lower())]=name
for c in '–—':cmap[ord(c)]=cmap[45]
cmap[8217]=cmap[39]
fb=FontBuilder(1000,isTTF=True)
fb.setupGlyphOrder(list(glyphs));fb.setupCharacterMap(cmap);fb.setupGlyf(glyphs);fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=930,descent=-120)
fb.setupNameTable({'familyName':'Shrine Cut','styleName':'Regular','fullName':'Shrine Cut','psName':'ShrineCut'})
fb.setupOS2(sTypoAscender=930,sTypoDescender=-120,usWinAscent=930,usWinDescent=120)
fb.setupPost();fb.setupMaxp();fb.font.flavor='woff';fb.save(Path(__file__).resolve().parents[1]/'assets/shrine.woff')
