import sys
from PIL import Image, ImageDraw
src,out,box,step,s=sys.argv[1],sys.argv[2],[int(v) for v in sys.argv[3].split(',')],int(sys.argv[4]),float(sys.argv[5]) if len(sys.argv)>5 else 2
im=Image.open(src).convert('RGB').crop(box); im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS); d=ImageDraw.Draw(im)
for x in range((box[0]//step+1)*step,box[2],step):
    X=(x-box[0])*s; d.line([(X,0),(X,im.height)],fill=(0,200,0) if x%(step*5)==0 else (0,90,0)); 
    if x%(step*2)==0: d.text((X+2,2),str(x),fill=(255,255,0)); d.text((X+2,im.height-12),str(x),fill=(255,255,0))
for y in range((box[1]//step+1)*step,box[3],step):
    Y=(y-box[1])*s; d.line([(0,Y),(im.width,Y)],fill=(0,200,0) if y%(step*5)==0 else (0,90,0)); d.text((2,Y+2),str(y),fill=(255,255,0)); d.text((im.width-26,Y+2),str(y),fill=(255,255,0))
im.save(out)
