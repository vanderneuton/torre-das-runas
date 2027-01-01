// Luz, cores e névoa do jogo original (three.js), com as mesmas contas.
#ifndef TORRE_INCLUDED
#define TORRE_INCLUDED
#include "UnityCG.cginc"
float4 _SolDir, _SolCor, _CeuCor, _ChaoCor, _NevoaCor, _LuzPos, _LuzCor;
float4 _Nevoa;  // x começo, y fim, z noite (0 a 1)
float4 _Vento;  // x tempo, y rajada, z pulso do cristal
float _Neve;    // quanto a neve já cobriu o chão (0 a 1)
float _Luta;    // 0 a 1: câmera da batalha
float4 _LuzEsc; // luz que o escudo joga no campo escuro durante a horda (cor dele, já com a força)

// três faixas de luz: sombra arroxeada, meio-tom e luz morna
float3 Faixa(float d)
{
    float c = d * 0.5 + 0.5;
    return c < 0.33333 ? float3(0.2902, 0.2980, 0.4392) : (c < 0.66667 ? float3(0.6510, 0.6431, 0.7216) : float3(1.0, 0.9843, 0.9412));
}
float3 Luz(float3 n, float3 p)
{
    float3 l = lerp(_ChaoCor.rgb, _CeuCor.rgb, 0.5 * n.y + 0.5) + Faixa(dot(n, _SolDir.xyz)) * _SolCor.rgb;
    float3 v = _LuzPos.xyz - p; float d = length(v);
    float q = pow(saturate(1.0 - d / _LuzPos.w), 1.6);
    float foraDoMuro = max(length(p.xz) - 74.0, 0.0) / 64.0; l += _LuzEsc.rgb * (foraDoMuro > 0.0 ? pow(saturate(1.0 - foraDoMuro), 1.5) : 1.0) * (0.75 + 0.25 * n.y);
    return l + Faixa(dot(n, v / max(d, 0.001))) * _LuzCor.rgb * q;
}
float3 Paleta(float3 c)
{
    float l = dot(c, float3(0.3, 0.59, 0.11)); c = lerp(float3(l, l, l), c, 1.1);
    c *= lerp(float3(0.93, 0.96, 1.1), float3(1.02, 1.0, 0.965), smoothstep(0.12, 0.75, l));
    c = saturate(c); return lerp(c, c * c * (3.0 - 2.0 * c), 0.16);
}
float3 Bruma(float3 c, float fundo, float alto, float forca)
{
    c = Paleta(lerp(c, _NevoaCor.rgb, smoothstep(_Nevoa.x, _Nevoa.y, fundo) * forca));
    float k = 1.0 - exp(-max(0.0, fundo - lerp(_Nevoa.x, _Nevoa.y, 0.07)) / (_Nevoa.y - _Nevoa.x) * 2.3);
    k *= 0.85 * exp(-max(0.0, alto - 34.0) / 26.0);
    return lerp(c, _NevoaCor.rgb + _NevoaCor.rgb * (1.0 - _NevoaCor.rgb) * 0.9, k);
}
float RuidoH(float2 p) { p = frac(p * float2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return frac((p.x + p.y) * p.x * 7.13); }
float RuidoN(float2 p)
{
    float2 i = floor(p), f = frac(p); f = f * f * (3.0 - 2.0 * f);
    return lerp(lerp(RuidoH(i), RuidoH(i + float2(1, 0)), f.x), lerp(RuidoH(i + float2(0, 1)), RuidoH(i + float2(1, 1)), f.x), f.y);
}
// a rajada corre pelo mundo como uma onda: 0 fora dela, 1 na crista
float Onda(float2 xz) { float f = dot(xz, float2(0.94, -0.34)) * 0.05 + 0.5 * sin(xz.y * 0.045 + xz.x * 0.02) - _Vento.x * 0.85; return pow(0.5 + 0.5 * sin(f), 4.0) * (0.35 + 0.65 * _Vento.y); }
// vento nas copas (guardado em uv2: x, z e altura do pé da planta; só o que está acima do pé balança): a árvore enverga quando a onda passa e as folhas tremem
float3 Balanco(float3 p, float3 pe)
{
    float H = max(p.y - pe.z - 1.2, 0.0), h = 0.05 * H / (1.0 + 0.07 * H), f = dot(pe.xy, float2(0.94, -0.34)) * 0.07 - _Vento.x * 1.3, o = Onda(pe.xy);
    float w = (0.5 * sin(f) + 0.22 * sin(f * 2.7 + pe.y * 0.3)) * (0.7 + 0.8 * _Vento.y) + 2.6 * o * (1.0 + 0.25 * sin(_Vento.x * 5.0 + pe.x));
    p.xz += float2(0.94, -0.34) * w * h * 3.0; p.y -= o * h * 0.7;
    float3 t = float3(sin(p.y * 2.3 + pe.x + _Vento.x * 4.1), sin(p.x * 1.9 + _Vento.x * 4.7), sin(p.z * 2.1 + pe.y + _Vento.x * 3.7));
    return p + t * (0.035 + 0.11 * o) * saturate(h * 6.0);
}
#endif
