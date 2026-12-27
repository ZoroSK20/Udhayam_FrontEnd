import json
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor

base=Path(__file__).resolve().parents[1]
pdf=Canvas(str(base/'public/udhayam-schedule.pdf'),pagesize=(960,640))
pdf.setTitle('Udhayam 2027 | Event schedule')
def hour(n):
    return str(n%12 or 12)+(' AM' if n<12 else ' PM')
def box(x,y,w,h,color):
    pdf.setFillColor(HexColor(color))
    pdf.rect(x,y,w,h,fill=1,stroke=0)
def label(x,y,text,size,color='#fff4da'):
    pdf.setFillColor(HexColor(color))
    pdf.setFont('Helvetica-Bold',size)
    pdf.drawString(x,y,text)
for day,rows in enumerate(json.loads((base/'src/program.json').read_text())):
    box(0,0,960,640,'#170d10')
    label(40,579,'UDHAYAM  /  EVENT SCHEDULE',26)
    label(805,579,['DAY ONE','DAY TWO'][day],20)
    box(40,556,880,4,'#eb1827')
    for i in range(8):
        x=95+i*110
        label(x-20,522,hour(9+i),15)
        box(x,65,0.6,442,'#795b59')
    for j,(name,start,end,color) in enumerate(rows):
        x=95+(start-9)*110
        y=460-j*56
        box(40,y+46,880,.55,'#795b59')
        box(x,y,(end-start)*110-2,40,'#fff4da')
        box(x,y,9,40,color)
        label(x+17,y+22,name,14,'#080708')
        label(x+17,y+7,hour(start)+' - '+hour(end),11,'#080708')
    label(40,29,'KIT  /  COIMBATORE',11)
    label(785,29,'DEMO PROGRAM',11)
    pdf.showPage()
pdf.save()
