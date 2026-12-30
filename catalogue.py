import csv
from math import sqrt
wood=[
[131,10.4,11.5,2.9,1.7],[123.3,10.3,11.3,2.9,1.7],[117.5,10.2,10.6,2.9,1.7],[110.4,10.2,10.7,2.9,1.8],
[104.9,10.1,10,3,1.5],[100.2,10.2,10,2.5,1.5],[93.5,10.2,9.5,3,1.5],[88.9,10.2,9.6,2.5,1.5],
[84,10.1,8.9,2.6,1.4],[79.2,10.2,8.9,2.3,1.3],[75,10.1,8.4,2.6,1.3],[71.3,9.2,8.4,2.3,1.2]]
metal=[
[67,64,19,78.6],[62,60,19,76.5],[66,62,18,72.7],[62,60,20,68.5],[60,57,17,64.7],[63,61,18,62.7],
[60,60,17,60.9],[59,57,18,56.4],[57,54,17,55.2],[54,52,17,54.4],[53,50,17,52.2],[52,49,17,49.6],
[49,46,15,48.1],[47,45,15,46.7],[46,44,14,45.5],[45,42,14,43.2],[43,40,14,41.5],[41,39,14,51.9],
[40,37,14,50.2],[37,35,13,48.9],[36,34,13,47.4],[35,33,12,45.4],[34,32,12,44.4],[33,30,12,43.1]]
def estimate(seq,i):
    k=i//2
    if i%2:return seq[k]
    if not k:return round(seq[0]*sqrt(seq[0]/seq[1]),1)
    if k==len(seq):return round(seq[-1]*sqrt(seq[-1]/seq[-2]),1)
    return round(sqrt(seq[k-1]*seq[k]),1)
with open('tuyaux.csv','w',encoding='utf-8-sig',newline='') as f:
    out=csv.writer(f,delimiter=';')
    out.writerow('id note cote matiere largeur profondeur hauteur pied cheminee bouchon OP OT percage dx dy source_section source_hauteur'.split())
    for i in range(73):
        note='Do Do# Ré Ré# Mi Fa Fa# Sol Sol# La La# Si'.split()[i%12]+str(i//12+1)
        ob=op=ot=''
        ch=0
        src='photo' if i%2 else 'interpolation'
        if i<12:
            l,foot,d,op,ot=[round(v*10) for v in wood[i]]
            w=estimate([71,64,59,55,51,47],i)
            h=l+foot
            src+=' 6738-39 + P PDF'
            hs='L + LP PDF'
        elif i<36:
            ob,w,op,l=metal[i-12]
            w0=w
            d=w
            h=round(l*10)
            foot=180
            ch=0 if i<28 else round(h*.16)
            src='OC OB PDF'
            hs='L PDF supposée totale'
        else:
            k=i-36
            w=d=estimate([30,27,25,23,21,19,18,17,15,14,13,12,11,10,9,8,7.5,7],k)
            h=estimate([355,338,310,285,270,260,250,242,230,222,238,230,221,215,217,201,205,198],k)
            foot=min(175,round(.7*h))
            if i<56:
                ch=round(h*(.19 if i<48 else .1))
                ob=w+1
            src+=' 6742-44'
            hs='estimation 6742-44'
        out.writerow([i+1,note,'Ut#' if i%2 else 'Ut','Bois' if i<12 else 'Métal',w,d,h,foot,ch,ob,op,ot,'',0,0,src,hs])
