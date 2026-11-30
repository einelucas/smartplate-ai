from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageOps
import numpy as np, math, wave, subprocess, pathlib, json, os
P=pathlib.Path(__file__).resolve().parents[1]; R=P.parents[2]; O=P/'output'; O.mkdir(exist_ok=True); (O/'frames').mkdir(exist_ok=True)
W,H,FPS=1080,1920,30
font=R/'app/fonts/Urbanist-Variable.ttf'
def f(size,weight=500):
    a=ImageFont.truetype(str(font),size)
    try:a.set_variation_by_axes([weight])
    except:pass
    return a
def txt(draw,xy,s,size,fill,weight=500,anchor='la'):
    draw.text(xy,s,font=f(size,weight),fill=fill,anchor=anchor)
def mix(a,b,t):return tuple(int(x+(y-x)*t) for x,y in zip(a,b))
def bg(top,bottom):
    y=np.linspace(0,1,H)[:,None,None]; x=np.linspace(-1,1,W)[None,:,None]; a=np.array(top)[None,None,:]*(1-y)+np.array(bottom)[None,None,:]*y; a=np.broadcast_to(a,(H,W,3)).copy(); glow=np.exp(-((x*.85)**2+(y-.48)**2*8))*10;return Image.fromarray(np.uint8(np.clip(a+glow,0,255)))
light=bg((234,244,243),(186,219,201));dark=bg((9,44,34),(17,78,54));cream=bg((252,247,230),(219,231,199))
def capture(name):return Image.open(P/'assets/captures'/f'{name}.png').convert('RGBA')
def rounded(im,r):
    m=Image.new('L',im.size);ImageDraw.Draw(m).rounded_rectangle((0,0,im.width-1,im.height-1),r,fill=255);im.putalpha(m);return im
def phone(name):
    im=capture(name);im=im.resize((540,1169),Image.Resampling.LANCZOS);im=rounded(im,58);out=Image.new('RGBA',(580,1210));d=ImageDraw.Draw(out);d.rounded_rectangle((0,0,579,1209),76,fill='#101614',outline='#a5b3ac',width=4);d.rounded_rectangle((7,7,572,1202),69,outline='#515d57',width=3);out.alpha_composite(im,(20,20));d.rounded_rectangle((234,30,346,48),10,fill='#101614');return out
phones={n:phone(n) for n in ['home','water','week','week-next','shopping','progress','progress-week']}
stories={n:rounded(capture('story-'+n).resize((340,604),Image.Resampling.LANCZOS),22) for n in ['weight','week','achievement']}
logo=Image.open(R/'public/logo.png').convert('RGBA');logo.thumbnail((260,260));milo=Image.open(R/'public/milo/tip-welcome.webp').convert('RGBA');milo.thumbnail((340,340))
scenes=[
(5,'01 / SMARTPLATEAI',['Uma nova forma','de cuidar de você.'],'home','dark'),
(7,'02 / SUA ROTINA',['Seu dia.','Seu progresso.'],'home','light'),
(5,'03 / INTELIGÊNCIA ARTIFICIAL',['Inteligência que','acompanha você.'],'home','cream'),
(8,'04 / PLANEJAMENTO',['Planeje melhor.','Alimente-se melhor.'],'week','light'),
(6,'05 / EVOLUÇÃO',['Cada pequena','conquista importa.'],'progress','dark'),
(6,'06 / COMPARTILHAMENTO',['Seu progresso','merece ser celebrado.'],'stories','cream'),
(5,'SMARTPLATEAI',['Grandes mudanças.','Pequenos passos.'],'end','dark')]
def ease(v):v=max(0,min(1,v));return v*v*(3-2*v)
def composite(base,im,x,y,scale=1,angle=0):
    if scale!=1:im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BICUBIC)
    if angle:im=im.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    base.paste(im,(round(x-im.width/2),round(y-im.height/2)),im)
def frame(i,t):
    dur,label,lines,kind,style=scenes[i];u=t/dur;e=ease(t/.8);b={'dark':dark,'cream':cream,'light':light}[style].copy();d=ImageDraw.Draw(b);ink='#f5f4e5' if style=='dark' else '#12392b';accent='#d0f64a' if style=='dark' else '#297f52'
    txt(d,(95,230),label,24,accent,750);d.line((95,278,985,278),fill=accent,width=2)
    yy=326+int((1-e)*32)
    for j,line in enumerate(lines):txt(d,(95,yy+j*88),line,69 if i!=5 else 63,ink,650)
    if kind=='end':
        composite(b,logo,540,840,1.04+.05*math.sin(u*math.pi));composite(b,milo,540,1160,1.3);d=ImageDraw.Draw(b);txt(d,(540,1430),'smartplateaibeta.vercel.app',34,ink,650,'ma');txt(d,(540,1510),'Seu bem-estar, todos os dias.',27,accent,500,'ma')
    elif kind=='stories':
        for j,n in enumerate(['weight','achievement','week']):
            x=[280,805,540][j]; y=[1085,1085,1080][j];sc=[1.02,1.02,1.28][j];ang=[9,-9,0][j]
            composite(b,stories[n],x,y+(1-e)*100+15*math.sin(u*math.pi+j),sc,ang)
        d=ImageDraw.Draw(b);txt(d,(95,1610),'Stories com a sua identidade.',31,ink,550)
    else:
        n=kind
        if i==1 and u>.63:n='water'
        if i==3:n='week' if u<.43 else 'week-next' if u<.72 else 'shopping'
        if i==4 and u>.57:n='progress-week'
        # Smooth camera movement; shots preserve the original viewport aspect.
        p=phones[n];sc=(.78 if i==0 else .82)+.035*math.sin(u*math.pi); x=540+18*math.sin(u*math.pi*2); y=1125+(1-e)*170
        if i==2:
            p=capture('home').crop((0,100,780,520));p=rounded(p.resize((850,458),Image.Resampling.LANCZOS),42);composite(b,p,540,825+(1-e)*80,1);composite(b,milo,540,1255,1.08+.03*math.sin(u*math.pi))
        else:
            shadow=Image.new('RGBA',(720,1300));sd=ImageDraw.Draw(shadow);sd.rounded_rectangle((75,60,645,1240),70,fill=(0,20,12,80));shadow=shadow.filter(ImageFilter.GaussianBlur(45));composite(b,shadow,x+18,y+32,sc);composite(b,p,x,y,sc,-2.2+4.4*ease(u))
        d=ImageDraw.Draw(b);footer=['Alimentação e bem-estar em um só lugar.','Metas, refeições e hidratação.','Recomendações para sua rotina.','Refeições, macros e lista de compras.','Histórico, metas e consistência.'][i];txt(d,(95,1630),footer,30,ink,500)
    # Short transition in brand color, no hard flash.
    a=1-ease(min(t,dur-t)/.22)
    if a>.01:b=Image.blend(b,Image.new('RGB',(W,H),(13,53,39)),a*.78)
    return b
duration=sum(x[0] for x in scenes);sr=48000
def soundtrack():
    t=np.arange(sr*duration,dtype=np.float64)/sr;audio=np.zeros(t.shape)
    beat=.5
    chords=[(130.81,164.81,196),(110,130.81,164.81),(87.31,130.81,174.61),(98,146.83,196)]
    for k,start in enumerate(np.arange(0,duration,2)):
        mask=(t>=start)&(t<start+2);v=t[mask]-start;env=np.minimum(v*4,1)*np.minimum((2-v)*2,1);audio[mask]+=.075*env*sum(np.sin(2*np.pi*n*v)+.14*np.sin(4*np.pi*n*v) for n in chords[k%4])/3
    for k,start in enumerate(np.arange(0,duration,beat)):
        mask=(t>=start)&(t<start+.32);v=t[mask]-start;n=chords[(k//4)%4][k%3]*4;audio[mask]+=.09*np.sin(2*np.pi*n*v)*np.exp(-12*v)*np.minimum(v*100,1)
        if k%2==0:audio[mask]+=.055*np.sin(2*np.pi*(48*v+10*(1-np.exp(-25*v))/25))*np.exp(-14*v)
    audio*=np.minimum(t/.6,1)*np.minimum((duration-t)/1.1,1);pcm=np.int16(np.clip(audio*32767,-32767,32767))
    with wave.open(str(O/'soundtrack.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(pcm.tobytes())
soundtrack()
previews=[]
for i,s in enumerate(scenes):
    im=frame(i,s[0]*.42);im.save(O/'frames'/f'{i+1:02}.jpg',quality=95);previews.append(im.resize((270,480)))
preview=Image.new('RGB',(270*4,480*2),(13,53,39))
for i,p in enumerate(previews):preview.paste(p,((i%4)*270,(i//4)*480))
preview.save(O/'preview.jpg',quality=94)
cmd=['ffmpeg','-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(O/'soundtrack.wav'),'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',str(O/'smartplate-launch.mp4')]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i,s in enumerate(scenes):
    for k in range(s[0]*FPS):proc.stdin.write(frame(i,k/FPS).tobytes())
    print('Rendered scene',i+1,flush=True)
proc.stdin.close()
if proc.wait():raise RuntimeError('FFmpeg failed')
probe=subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(O/'smartplate-launch.mp4')]);(O/'validation.json').write_bytes(probe);print(probe.decode())
