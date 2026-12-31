/* CROSSED POLARS, the calculated part, step 2 of 4: how heat and frost go down into wet rock, and a search for the rock that fits. Apache-2.0.
       cc -O3 -march=native -ffast-math -o fit calc/fit.c -lm
       ./fit s.bin fit 11 60 p11.txt        (s.bin from series.py; the seed; seconds; the file for every set that was tried and kept)
   Two columns of rock down to 100 m, the hole and the colder crest beside it, which pass heat to each other. Heat is conducted; what freezes
   gives its heat off, what thaws takes it up, over a small range below 0 °C; when the snow goes, meltwater runs in and freezes. Fourteen
   numbers describe a rock: water at five depths, how well it conducts thawed and frozen, the range, the heat it holds, the meltwater, how much
   heat passes to the crest, and how the crest's top differs in winter and in summer. The same scheme stands in rock.js, which the page runs;
   the two were held against each other over all 48 sets. */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <time.h>
#define LAT 3.34e8
#define MAXN 140
static int N; static double Z[MAXN],DZ[MAXN];
static int n,nl,nr,firstR,nd; static float *zl,*zr,*zd,*vd,*tl,*tr,*L,*R,*deep; static int *seg;
typedef struct{double w[5],kt,kf,t0,c,m,a,fw,fs,ds;}Par;
typedef struct{float LW[MAXN],H[MAXN],T[MAXN];double cold;}Col;
static double lerp(const double*x,const double*y,int m,double q){if(q<=x[0])return y[0];for(int i=1;i<m;i++)if(q<=x[i])return y[i-1]+(y[i]-y[i-1])*(q-x[i-1])/(x[i]-x[i-1]);return y[m-1];}
static const double KN[5]={.4,3,7,12,20};
static void water(Col*s,const Par*p){for(int i=0;i<N;i++)s->LW[i]=LAT*lerp(KN,p->w,5,Z[i]);s->cold=0;}
static void set(Col*s,const Par*p,const double*x,const double*y,int m){for(int i=0;i<N;i++){double t=lerp(x,y,m,Z[i]);s->T[i]=t;s->H[i]=t>=0?p->c*t:p->c*t-s->LW[i]*(-t)/(p->t0-t);}}
static float RD[MAXN],HD[MAXN];
static void day(Col*restrict s,const Par*p,double a,double b,const Col*restrict side,int M){
  const float c=p->c,t0=p->t0,dt=86400./M,kt=p->kt,kf=p->kf,ic=1/c,i2c=1/(2*c),ex=p->a;float*restrict H=s->H,*restrict T=s->T,*restrict LW=s->LW;float W[MAXN],F[MAXN+1];
  s->cold=a<-.4?(s->cold<60?s->cold+1:60):a>.5?0:s->cold;double melt=(s->cold>20&&a>-.25&&a<.35&&b>=a-.08)?p->m*86400:0;
  if(melt>0)for(int i=0;i<N&&melt>0&&Z[i]<14;i++)if(H[i]<-.02*LW[i]){double need=(-.02*LW[i]-H[i])*DZ[i],g=need<melt?need:melt;H[i]+=g/DZ[i];melt-=g;}
  for(int m=0;m<M;m++){const float top=a+(b-a)*(m+.5)/M;
    for(int i=0;i<N;i++){float t=T[i]<0?T[i]:0,ph=t0/(t0-t);W[i]=HD[i]/(kf+(kt-kf)*ph);}   /* half a cell's resistance */
    F[0]=(top-T[0])/W[0];for(int i=1;i<N;i++)F[i]=(T[i-1]-T[i])/(W[i-1]+W[i]);F[N]=-.02f;
    if(side){const float*restrict ST=side->T;for(int i=0;i<N;i++)H[i]+=dt*((F[i]-F[i+1])*RD[i]+ex*(ST[i]-T[i]));}else for(int i=0;i<N;i++)H[i]+=dt*(F[i]-F[i+1])*RD[i];
    for(int i=0;i<N;i++){float h=H[i],g=h<0?-h:0,B=c*t0+LW[i]-g,u=(B-sqrtf(B*B+4*c*g*t0))*i2c,v=h*ic;T[i]=h>=0?v:u;}}
}
static double at(const Col*s,double z){if(z<=Z[0])return s->T[0];int i=1;if(z<23.5){i=(int)((z-.4)/.4+.5);if(i<1)i=1;while(i>1&&Z[i-1]>z)i--;while(Z[i]<z)i++;}else while(i<N-1&&Z[i]<z)i++;double f=(z-Z[i-1])/(Z[i]-Z[i-1]);return s->T[i-1]+(s->T[i]-s->T[i-1])*f;}
static int profile(const float*zz,const float*row,int m,double*x,double*y,const Col*below){int k=0;for(int j=0;j<m;j++)if(!isnan(row[j])){x[k]=zz[j];y[k]=row[j];k++;}double lz=x[k-1],lv=y[k-1];
  if(below){double r=at(below,lz);for(double z=lz+1.5;z<98;z+=3){double w=exp(-(z-lz)/8);x[k]=z;y[k]=at(below,z)+(lv-r)*w;k++;}}else{double xd[32],yd[32];for(int i=0;i<nd;i++){xd[i]=zd[i];yd[i]=vd[i];}double r=lerp(xd,yd,nd,lz);for(double z=lz+1.5;z<98;z+=3){double w=exp(-(z-lz)/15);x[k]=z;y[k]=lerp(xd,yd,nd,z)+(lv-r)*w;k++;}}return k;}
static int cnt(const float*r,int m){int k=0;for(int j=0;j<m;j++)k+=!isnan(r[j]);return k;}
static double gapm(const float*zz,const float*r,int m,double foot){double x[32],y[32];int k=0;for(int j=0;j<m;j++)if(!isnan(r[j])){x[k]=zz[j];y[k]=r[j];k++;}if(k<6||x[k-1]<foot-2.6)return -1;int g=0;for(double z=.5;z<=foot+.01;z+=.1)if(lerp(x,y,k,z)>=0)g++;return g*.1;}
static double gaps(const Col*s,double foot){int g=0;for(double z=.5;z<=foot+.01;z+=.1)if(at(s,z)>=0)g++;return g*.1;}
static float *GL,*GR;
typedef struct{double e,wrong,gap,deep,cost;}Fit;
/* M: the first hole, begun anew from its readings after every gap; S: the colder crest beside it, running through */
static Fit run(const Par*p,float*rec,Col*endM,Col*endS,float*recR,int rightToo){
  Col M,S,Q;water(&M,p);water(&S,p);water(&Q,p);double x[80],y[80];int k=0;while(cnt(L+k*nl,nl)<10)k++;int m=profile(zl,L+k*nl,nl,x,y,0);set(&M,p,x,y,m);for(int i=0;i<m;i++)y[i]+=p->ds;set(&S,p,x,y,m);
  double e=0,ge=0,de=0;int c=0,w=0,gc=0,dc=0,since=0,unread=0;const int M_=4;int q=0;
  for(int d=k;d<n-1;d++){
    double a=tl[d],b=tl[d+1];Col so=S;day(&S,p,a<0?a*p->fw:a*p->fs,b<0?b*p->fw:b*p->fs,0,M_);
    if(seg[d]||seg[d+1]){unread=1;day(&M,p,a,b,&so,M_);}
    else{ if(unread&&cnt(L+d*nl,nl)>=10){m=profile(zl,L+d*nl,nl,x,y,&M);set(&M,p,x,y,m);unread=0;since=0;} day(&M,p,a,b,&so,M_);since++; }
    if(isnan(M.T[0])||fabs(M.T[3])>60){Fit f={99,99,99,99,999};return f;}
    if(rightToo&&d>=firstR+2){if(!q){m=profile(zr,R+d*nr,nr,x,y,&M);set(&Q,p,x,y,m);q=1;}day(&Q,p,tr[d],tr[d+1],&so,M_);if(recR)recR[d+1]=gaps(&Q,22.5);}
    if(rec)rec[d+1]=gaps(&M,13);
    if(!isnan(deep[(d+1)*2])){de+=fabs(at(&S,17)-deep[(d+1)*2])+fabs(at(&S,22)-deep[(d+1)*2+1]);dc+=2;}
    if(!unread&&since>30&&d%3==0){const float*r=L+(d+1)*nl;for(int j=3;j<nl;j++)if(!isnan(r[j])){double t=at(&M,zl[j]),u=(t-r[j])/(.12+fabs(r[j])*.5);u*=u;e+=u<9?u:9;c++;w+=(t<0)!=(r[j]<0);}
      if(GL[d+1]>=0){ge+=fabs(gaps(&M,13)-GL[d+1]);gc++;}}
  }
  if(endM)*endM=M;if(endS)*endS=S;Fit f;f.e=sqrt(e/c);f.wrong=(double)w/c;f.gap=ge/gc;f.deep=de/dc;f.cost=f.e+2.5*f.wrong+.7*f.gap+2.*f.deep;return f;}
#define DIM 14
static const double LO[DIM]={.002,.002,.002,.002,.002,.8,.0,.005,1.7e6,.3,.0005,.7,.4,-.6},HI[DIM]={.25,.20,.15,.12,.12,4.5,.6,.15,2.8e6,60,1.2,4,1.2,.3};
static const int LG[DIM]={1,1,1,1,1,1,0,1,1,1,1,1,1,0};
static Par dec(const double*u){double v[DIM];for(int i=0;i<DIM;i++){double q=u[i]<0?0:u[i]>1?1:u[i];v[i]=LG[i]?exp(log(LO[i])+q*(log(HI[i])-log(LO[i]))):LO[i]+q*(HI[i]-LO[i]);}Par p;for(int i=0;i<5;i++)p.w[i]=v[i];p.kt=v[5];p.kf=v[5]*(1+v[6]);if(p.kf>5.6)p.kf=5.6;p.t0=v[7];p.c=v[8];p.m=v[9];p.a=v[10];p.fw=v[11];p.fs=v[12];p.ds=v[13];return p;}
static unsigned long long sd;static double rnd(void){sd=sd*6364136223846793005ULL+1442695040888963407ULL;return (sd>>11)/9007199254740992.;}
static double gauss(void){return sqrt(-2*log(1-rnd()))*cos(2*M_PI*rnd());}
static void rd(void*p,size_t s,size_t c,FILE*f){if(fread(p,s,c,f)!=c)exit(3);}
int main(int ac,char**av){
  double z=.4;int g=0;while(z<100){double d=z<23.9?.4:fmin(8,.4*pow(1.3,++g));Z[N]=z+d/2;DZ[N]=d;RD[N]=1/d;HD[N]=d/2;N++;z+=d;}
  FILE*f=fopen(av[1],"rb");int h[5];rd(h,4,5,f);n=h[0];nl=h[1];nr=h[2];firstR=h[3];nd=h[4];
  #define AL(p,c) p=malloc(4*(size_t)(c));rd(p,4,c,f);
  AL(zl,nl)AL(zr,nr)AL(zd,nd)AL(vd,nd)AL(tl,n)AL(tr,n)AL(seg,n)AL(L,n*nl)AL(R,n*nr)AL(deep,n*2) fclose(f);
  GL=malloc(4*n);GR=malloc(4*n);for(int d=0;d<n;d++){GL[d]=gapm(zl,L+d*nl,nl,13);GR[d]=gapm(zr,R+d*nr,nr,22.5);}
  if(!strcmp(av[2],"fit")){sd=atoi(av[3])*7919+17;double T=atof(av[4]);struct timespec t0,t1;clock_gettime(CLOCK_MONOTONIC,&t0);enum{NP=36};static double X[NP][DIM],F[NP];FILE*o=fopen(av[5],"w");int ev=0;
    for(int i=0;i<NP;i++){for(int k=0;k<DIM;k++)X[i][k]=rnd();Par p=dec(X[i]);F[i]=run(&p,0,0,0,0,0).cost;ev++;}
    for(;;){for(int i=0;i<NP;i++){int a=rnd()*NP,b=rnd()*NP,ord=0;double best=1e9;int bi=i;for(int t=0;t<5;t++){int c=rnd()*NP;if(F[c]<best){best=F[c];bi=c;}}(void)ord;double Fk=.35+.55*rnd(),u[DIM];int jr=rnd()*DIM;for(int k=0;k<DIM;k++){u[k]=X[i][k];if(rnd()<.85||k==jr)u[k]+=Fk*(X[bi][k]-X[i][k])+Fk*(X[a][k]-X[b][k])+.004*gauss();if(u[k]<0)u[k]=-u[k]*.5;if(u[k]>1)u[k]=1-(u[k]-1)*.5;}
        Par p=dec(u);double c=run(&p,0,0,0,0,0).cost;ev++;fprintf(o,"%.5f",c);for(int k=0;k<DIM;k++)fprintf(o," %.5f",u[k]);fprintf(o,"\n");if(c<=F[i]){F[i]=c;memcpy(X[i],u,sizeof u);}}
      clock_gettime(CLOCK_MONOTONIC,&t1);if(t1.tv_sec-t0.tv_sec>T)break;}
    int b=0;for(int i=1;i<NP;i++)if(F[i]<F[b])b=i;Par p=dec(X[b]);Fit r=run(&p,0,0,0,0,0);printf("seed %s ev %d cost %.4f e %.3f wrong %.4f gap %.2f deep %.3f | w %.4f %.4f %.4f %.4f %.4f kt %.2f kf %.2f t0 %.4f c %.2e m %.2f a %.4f fw %.2f fs %.2f ds %.2f\n",av[3],ev,r.cost,r.e,r.wrong,r.gap,r.deep,p.w[0],p.w[1],p.w[2],p.w[3],p.w[4],p.kt,p.kf,p.t0,p.c,p.m,p.a,p.fw,p.fs,p.ds);fclose(o);}
  if(!strcmp(av[2],"eval")){double u[DIM];float*g1=malloc(4*n),*g2=malloc(4*n);while(1){double c;if(scanf("%lf",&c)!=1)break;for(int k=0;k<DIM;k++)if(scanf("%lf",u+k)!=1)return 4;Par p=dec(u);for(int d=0;d<n;d++)g1[d]=g2[d]=-1;Fit r=run(&p,g1,0,0,g2,1);printf("{\"cost\":%.4f,\"e\":%.4f,\"wrong\":%.4f,\"gap\":%.3f,\"deep\":%.3f,\"L\":[",r.cost,r.e,r.wrong,r.gap,r.deep);for(int d=0;d<n;d++)printf("%s%.1f",d?",":"",g1[d]);printf("],\"R\":[");for(int d=firstR;d<n;d++)printf("%s%.1f",d>firstR?",":"",g2[d]);printf("]}\n");}}
  return 0;}
