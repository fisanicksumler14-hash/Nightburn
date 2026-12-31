import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.util.Random;
import java.io.File;
import java.util.stream.IntStream;

// Original periodic 3D cloud volume. RGB stores integrated density, transmitted
// sunlight and skylight, so the runtime shader can relight it for each venue.
public class BakeWeather {
 static final int N=512,M=N-1,H=52,S=N*N,W=3584,D=640;
 static float[] rho=new float[S*H],sun=new float[S*H],top=new float[S*H],white=new float[128*128*128];
 static float sat(float x){return Math.min(1,Math.max(0,x));}
 static float smooth(float x){float u=sat(x);return u*u*(3-2*u);}
 static float mix(float a,float b,float f){return a+(b-a)*f;}
 static float n(float x,float y,float z,int period){
  int i=(int)(x+1024),j=(int)(y+1024),k=(int)(z+1024);
  float u=smooth(x+1024-i),v=smooth(y+1024-j),w=smooth(z+1024-k);
  int x0=i&(period-1),x1=i+1&(period-1),z0=(k&(period-1))<<7,z1=(k+1&(period-1))<<7,y0=(j&127)<<14,y1=(j+1&127)<<14;
  return mix(mix(mix(white[x0+z0+y0],white[x1+z0+y0],u),mix(white[x0+z1+y0],white[x1+z1+y0],u),w),
   mix(mix(white[x0+z0+y1],white[x1+z0+y1],u),mix(white[x0+z1+y1],white[x1+z1+y1],u),w),v);
 }
 static float layer(float[] a,float x,float z,int j){
  int i=(int)(x+4096),k=(int)(z+4096),p=j*S;
  float u=x+4096-i,v=z+4096-k;
  int i0=i&M,i1=(i+1)&M,k0=(k&M)*N,k1=((k+1)&M)*N;
  return mix(mix(a[p+k0+i0],a[p+k0+i1],u),mix(a[p+k1+i0],a[p+k1+i1],u),v);
 }
 static float at(float[] a,float x,float z,float h){
  int i=(int)h;
  return mix(layer(a,x,z,i),layer(a,x,z,i+1),h-i);
 }
 static int pack(float f){return Math.round(sat(f)*255);}
 static void bake(BufferedImage img,int frame){
  Random rnd=new Random(82269+frame*91);
  for(int i=0;i<white.length;i++)white[i]=rnd.nextFloat();
  IntStream.range(0,H).parallel().forEach(j->{
   for(int z=0;z<N;z++)for(int x=0;x<N;x++){
    float y=(float)j/(H-1),u=x/(float)N,v=z/(float)N,t=j/(float)N;
    float warp=n(u*16,t*16,v*16,16)-.5f;
    u+=.056f*warp+.021f*y;v+=.054f*(n(v*8,t*8,u*8,8)-.5f);
    float cover=.50f*n(u*4,.2f,v*4,4)+.25f*n(u*8,.8f,v*8,8)+.25f*n(u*16,.5f,v*16,16);
    float wisps=.17f*n(u*32,t*42,v*32,32)+.105f*n(v*64,t*73,u*64,64)+.06f*n(u*128,t*127,v*128,128);
    float g=.39f*cover+.275f*n(u*8,t*13,v*8,8)+wisps;
    float profile=.125f*(float)Math.pow(Math.abs(y-.34f)*1.72f,2.5)+.19f*(1-smooth(y*5.9f));
    float d=sat((g-(frame==0?.481f:.443f)-profile)*9.5f);
    rho[j*S+z*N+x]=d*smooth(y*11)*smooth((1-y)*5);
   }
  });
  float ratio=frame==0?3.7f:1.75f;
  for(int j=H-1;j>=0;j--)for(int z=0;z<N;z++)for(int x=0;x<N;x++){
    int k=j*S+z*N+x;
    float above=j==H-1?0:top[k+S],dir=j==H-1?0:layer(sun,x,z-ratio,j+1);
    top[k]=above+.14f*rho[k];sun[k]=dir+.14f*rho[k]*ratio;
  }
  for(int i=0;i<sun.length;i++){sun[i]=(float)Math.exp(-sun[i]*.88);top[i]=(float)Math.exp(-top[i]*.82);}
  IntStream.range(0,D).parallel().forEach(row->{
    double a=(D-row-.5)/D*1.36, y=Math.sin(a),r=Math.cos(a);
    for(int col=0;col<W;col++){
     double az=((col+.5)/W-.5)*2*Math.PI;
     float dx=(float)(Math.sin(az)*r),dz=(float)(-Math.cos(az)*r),dy=(float)y;
     float jitter=((col*7781+row*9323)&255)/255f,L=0,B=0,T=1;
     float alt=frame==0?79:60,dist=alt/(dy+.037f);
     for(float t=dist+jitter;t<1350 && T>.006f;){
      float h=t*dy-alt+t*t*.000052f;
      if(h>=H-1)break;
      float dt=1.03f+t*.0071f;
      if(h>=0){
       float x=138+t*dx,z=94+t*dz;
       float d=at(rho,x,z,h);
       if(d>.001f){
        float opacity=1-(float)Math.exp(-d*dt*.156);
        L+=at(sun,x,z,h)*T*opacity;
        B+=at(top,x,z,h)*T*opacity;
        T*=1-opacity;
       }
      }
      t+=dt;
     }
     img.setRGB(col,frame*D+row,(pack(1-T)<<16)|(pack((float)Math.sqrt(L))<<8)|pack(B));
    }
  });
 }
 public static void main(String[] args)throws Exception{
  BufferedImage img=new BufferedImage(W,D*2,BufferedImage.TYPE_INT_RGB);
  bake(img,0);bake(img,1);
  ImageIO.write(img,"png",new File(args[0]));
 }
}
