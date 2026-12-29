// Офлайн-рендер конденсата для № 08. Вход и выход — RGB24, см. render.sh.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

namespace {
constexpr int width = 1774, height = 887, cropWidth = 1400, cropHeight = 800;
constexpr int fps = 30, frames = 150;
struct Color {
    float r, g, b;
    Color operator+(Color c) const { return {r+c.r,g+c.g,b+c.b}; }
    Color operator*(float t) const { return {r*t,g*t,b*t}; }
};
inline Color mix(Color a, Color b, float t) { return a*(1-t) + b*t; }
inline float sat(float v) { return std::clamp(v, 0.f, 1.f); }
inline float smooth(float a, float b, float x) {
    float t = sat((x-a)/(b-a));
    return t*t*(3-2*t);
}
inline float sq(float x) { return x*x; }
inline float bell(float x) { return std::exp(-x*x); }
std::mt19937 generator(8);
float random01() { return generator() / 4294967296.f; }
float grain[256][256];
float noise(float x, float y) {
    int i = std::floor(x), j = std::floor(y);
    float u = smooth(0,1,x-i), v = smooth(0,1,y-j);
    auto row = [&](int k) { return grain[k&255][i&255]*(1-u)+grain[k&255][(i+1)&255]*u; };
    return row(j)*(1-v)+row(j+1)*v;
}

// Контур внутренней стороны стекла в координатах services/lamp.webp.
struct Point { float x, y; };
template<size_t N> float curve(float x, const Point (&points)[N]) {
    for (size_t i=1; i<N; ++i) {
        auto a=points[i-1], b=points[i];
        if (x<=b.x) return a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
    }
    return points[N-1].y;
}
constexpr Point top[]={{0,288},{34,205},{68,174},{127,149},{211,132},{308,130},
    {437,142},{685,180},{1054,252},{1270,288},{1540,330}};
constexpr Point bottom[]={{0,120},{34,291},{62,393},{100,492},{142,564},{209,625},
    {300,649},{468,663},{706,666},{905,654},{1175,612},{1270,588},{1400,516},{1540,416}};

using Image = std::array<Color,width*height>;
Image source, blur, temp;
float field[width*height], staticDrops[width*height];
struct Glass {
    float cover, fog, dry, trail, trailTime;
    Color haze, light;
};
Glass glass[width*height];
unsigned char pixels[cropWidth*cropHeight*3];

// Три прохода скользящего среднего приближают рассеяние света в плёнке воды.
void soften(const Image& in, Image& out, int dx, int dy, int radius) {
    int step = dy*width+dx;
    int size = dx ? width : height;
    for (int line=0; line<(dx ? height : width); ++line) {
        int start = dx ? line*width : line;
        auto sample = [&](int x) { return in[start+std::clamp(x,0,size-1)*step]; };
        Color sum{};
        for (int x=-radius; x<=radius; ++x) sum=sum+sample(x);
        for (int x=0; x<size; ++x) {
            out[start+x*step]=sum*(1.f/(2*radius+1));
            sum=sum+sample(x+radius+1)+sample(x-radius)*(-1.f);
        }
    }
}

// Сначала капля удерживается на стекле, затем ускоряется, собирая соседние.
constexpr Point descent[]={{0,222},{.4f,224},{.68f,236},{.87f,246},{1.07f,279},
    {1.23f,337},{1.4f,359},{1.55f,370},{1.82f,458},{2.15f,594},{2.48f,653}};
// Сглаживаем скорость до и после слияния с крупными каплями.
float position(float t) {
    return (curve(t-.05f,descent) + 2*curve(t,descent) + curve(t+.05f,descent))*.25f;
}
float track(float y) {
    return 526 + .082f*(y-220) + 7*std::sin((y-220)*.022f) + 1.7f*std::sin(y*.079f);
}
float arrival(float y) {
    for (size_t i=1; i<std::size(descent); ++i) {
        auto a=descent[i-1], b=descent[i];
        if (y<=b.y) return a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
    }
    return 5;
}

void prepare() {
    for (auto& row : grain) for (auto& n : row) n=random01()-.5f;
    blur=source;
    for (int r : {7,11,13}) {
        soften(blur,temp,1,0,r);
        soften(temp,blur,0,1,r);
    }
    for (int y=0; y<height; ++y) for (int x=0; x<cropWidth; ++x) {
        int i=y*width+x;
        auto& p=glass[i];
        float depth=std::min(y-curve(x,top),curve(x,bottom)-y);
        float coarse=noise(x/201.f,y/140.f)+.56f*noise(x/76.f,y/83.f);
        float fine=noise(x/24.f,y/32.f)+.5f*noise(x/9.f,y/13.f);
        float micro=random01()-.5f;
        p.cover=smooth(1,20,depth);
        p.fog=sat(.86f+coarse*.49f+fine*.14f+micro*.12f+.13f*std::sin(x*.008f+y*.005f));
        p.dry=2.39f+coarse*1.42f+fine*.27f+micro*.24f+.65f*std::sin(x*.006f-y*.003f)
            +.38f*std::cos(y*.015f)+.38f*(1-smooth(10,130,depth));
        p.dry=std::clamp(p.dry,1.25f,3.42f);
        p.trail=0;
        if (y>=222 && y<=653) {
            float dx=std::abs(x-track(y));
            p.trail=1-smooth(10,24+5*noise(x/9.f,y/13.f),dx);
            p.trailTime=arrival(y);
            p.dry=std::max(p.dry,(p.trailTime+1.f)*p.trail);
        }
        float ambient=82+70*bell((y-213)/200.f)+coarse*24+fine*8+micro*33;
        p.haze=blur[i]*.63f+Color{.91f,.96f,1.f}*(ambient*.61f);
        // Свет проектора проходит через линзу, затем рассеивается вокруг неё.
        float r=std::sqrt(sq((x-573)/105.f)+sq((y-388)/102.f));
        float core=(1-smooth(.67f,1.01f,r))*(.68f+.32f*bell(r*2));
        p.light=Color{1,.99f,.97f}*(core*212)+Color{.48f,.76f,1}*
            (99*bell(r/1.09f)+36*bell(r/2.15f)+46*bell((r-.88f)*13));
    }
}

// Карта высоты капель. Плавное объединение поверхностей даёт общую шейку.
void bead(float x, float y, float rx, float ry, float tilt=0) {
    if (rx<.2f || ry<.2f) return;
    for (int j=std::max(1,int(y-ry-1)); j<std::min(height-1,int(y+ry+2)); ++j) {
        float v=(j-y)/ry;
        float cx=x+tilt*v;
        float radius=rx*(1+(ry>rx*1.32f ? .29f : .12f)*v);
        for (int i=std::max(1,int(cx-radius-1)); i<std::min(width-1,int(cx+radius+2)); ++i) {
            float d=1-v*v-sq((i-cx)/radius);
            if (d<=0) continue;
            float h=rx*(std::sqrt(.12f+d)-.34641f);
            auto& z=field[j*width+i];
            float k=std::min(1.3f,std::min(z,h));
            z=std::max(z,h)+(k>0 ? sq(std::max(0.f,k-std::abs(z-h)))*.25f/k : 0.f);
        }
    }
}

void condensation() {
    for (int n=0; n<58000; ++n) {
        float x=30+random01()*1380, y=127+random01()*540;
        auto& p=glass[int(y)*width+int(x)];
        if (p.cover==0 || random01()>p.fog*p.fog) continue;
        float r=.54f+random01()*1.35f+std::pow(random01(),12.f)*5.7f;
        if (std::abs(x-track(y))<r+17 && y>=200 && r>3.4f) continue;
        if (r>2 && field[int(y)*width+int(x)]>0) continue;
        bead(x,y,r,r*(.83f+.48f*random01()),(random01()-.5f)*r*.52f);
    }
    std::copy_n(field,width*height,staticDrops);
}

void movingWater(float t) {
    std::copy_n(staticDrops,width*height,field);
    float cy=position(t);
    float join=smooth(.24f,.78f,t);
    float rx=(10+5*join+3*smooth(280,400,cy))*(1-smooth(2.45f,3.44f,t));
    float speed=position(t+.03f)-cy;
    for (float y : {244,272,300,339,358,395,437,469,540,593,630}) {
        float r=(7+2*std::sin(y))*(1-smooth(y-5,y+5,cy));
        bead(track(y)+3*std::cos(y),y,r,r*1.15f);
    }
    bead(track(cy),cy,rx,rx*(1.16f+.063f*speed),.14f*speed);
    // После прохода основной капли остаются мелкие на краях дорожки.
    for (int y=229; y<cy-18; y+=4) {
        float side=std::sin(y*1.79f);
        float r=.7f+1.7f*std::abs(side);
        bead(track(y)+side*11,y,r,1.22f*r);
    }
}

// Градиент высоты задаёт наклон поверхности. Отдельно считаем преломлённый
// вид внутренностей фары, блик верхнего софтбокса и свет в нижней кромке.
Color refract(int x, int y, int i, Color wet) {
    float dx=.5f*(field[i+1]-field[i-1]), dy=.5f*(field[i+width]-field[i-width]);
    float scale=1/std::sqrt(1+dx*dx+dy*dy);
    dx*=scale; dy*=scale;
    int sx=std::clamp(int(x+dx*336),0,width-1);
    int sy=std::clamp(int(y+dy*282),0,height-1);
    int s=sy*width+sx;
    float shine=bell((dy-.48f)*7.f)*bell((dx-.15f)*2.4f);
    float rim=bell((dy+.53f)*6.f)*bell(dx*1.8f);
    Color ref=mix(blur[s],source[s],.38f);
    return wet*(.26f+.19f*scale)+ref*.5f+Color{.91f,.97f,1}*(192*shine+117*rim+10);
}

void render(float t) {
    movingWater(t);
    float light=smooth(3.64f,4.76f,t);
    for (int y=48; y<48+cropHeight; ++y) for (int x=0; x<cropWidth; ++x) {
        int i=y*width+x;
        auto& p=glass[i];
        Color c=source[i];
        if (p.cover>0) {
            float trail=p.trail*smooth(0,.06f,t-p.trailTime);
            float fog=p.fog*(1-smooth(p.dry-.89f,p.dry+.79f,t))*(1-.86f*trail);
            Color wet=mix(c,p.haze,fog);
            if (field[i]>0) {
                float beadLife=1-smooth(p.dry-.3f,p.dry+.75f,t);
                if (p.trail>0 && t>p.trailTime && field[i] == staticDrops[i]) beadLife*=1-trail;
                wet=mix(wet,refract(x,y,i,wet),sat(field[i]*2)*beadLife);
            }
            c=mix(c,wet,p.cover);
        }
        c=c+p.light*light;
        int o=((y-48)*cropWidth+x)*3;
        for (float v : {c.r,c.g,c.b}) pixels[o++]=std::clamp(v+.5f,0.f,255.f);
    }
    std::fwrite(pixels,1,sizeof pixels,stdout);
}
}

int main(int argc, char** argv) {
    for (auto& c : source) {
        unsigned char rgb[3];
        if (std::fread(rgb,1,3,stdin)!=3) return 1;
        c={float(rgb[0]),float(rgb[1]),float(rgb[2])};
    }
    prepare();
    condensation();
    if (argc>1) for (int i=1; i<argc; ++i) render(std::atof(argv[i]));
    else for (int i=0; i<frames; ++i) render(float(i)/fps);
}
