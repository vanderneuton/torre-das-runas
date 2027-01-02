#include "Torre.cginc"
sampler2D _MainTex; float4 _Cor, _Emi; float _Corte, _Balanca, _Montanha;
float _Pisca; // clarão de quem levou um golpe (posto peça por peça; fora da batalha é zero)
struct entra { float4 vertex : POSITION; float3 normal : NORMAL; float4 color : COLOR; float2 uv : TEXCOORD0; float3 pe : TEXCOORD1; };
struct passa { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float2 uv : TEXCOORD1; float3 w : TEXCOORD2; float fundo : TEXCOORD3; float4 cor : COLOR; };
passa vert(entra v)
{
    passa o; float3 w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; if (_Balanca > 1.5)
    {   // bandeira: a ponta solta ondula, mais na rajada
        float u = v.uv.x, g = _Vento.y; w.y -= u * u * 0.18 * (1.0 - g); w.xz += normalize(mul((float3x3)unity_ObjectToWorld, float3(0.0, 0.0, 1.0)).xz + 0.0001) * sin(u * 5.72 - _Vento.x * (6.0 + 6.0 * g) + w.x * 0.7) * 0.32 * u * (1.0 + g);
    }
    else if (_Balanca > 0.5) w = Balanco(w, v.pe);
    o.pos = mul(UNITY_MATRIX_VP, float4(w, 1.0)); o.fundo = -mul(UNITY_MATRIX_V, float4(w, 1.0)).z;
    o.n = UnityObjectToWorldNormal(v.normal); o.uv = v.uv; o.w = w; o.cor = v.color * _Cor; o.cor.rgb *= 1.0 + 2.4 * _Pisca; return o;
}
// folhinhas pintadas na copa, espalhadas: umas claras, outras escuras, cada uma virada para um lado. A onda do vento passa clareando e mexendo nelas
float3 Folhas(float3 c, float2 uv, float3 w)
{
    float o = Onda(w.xz), t = _Vento.x, longe = saturate(1.7 - 3.0 * max(fwidth(uv.x), fwidth(uv.y))), fila = floor(uv.y), u = uv.x + 0.5 * (fila - 2.0 * floor(fila * 0.5));
    float2 id = float2(floor(u), fila), f = float2(frac(u), frac(uv.y)) - 0.5; float r = RuidoH(id + 3.0), r2 = RuidoH(id + 41.0);
    f -= (float2(r2, RuidoH(id + 77.0)) - 0.5) * 0.36; float a = (r2 - 0.5) * 2.2 + sin(t * (3.0 + 2.0 * r) + r * 40.0) * (0.12 + 0.6 * o), s, k; sincos(a, s, k); f = float2(f.x * k - f.y * s, f.x * s + f.y * k);
    float d = abs(f.x) / 0.19 + f.y * f.y / 0.13 - 1.0, q = max(fwidth(d), 0.05), m = (1.0 - smoothstep(-q, q, d)) * longe; // folha pontuda nas duas pontas
    float claro = step(0.5, r), escuro = step(r, 0.27); c *= 1.0 + m * (0.3 * claro - 0.24 * escuro);
    return lerp(c, c * 1.32 + float3(0.05, 0.06, 0.01), saturate(o * 1.2) * (0.5 + 0.5 * claro * m));
}
float4 Pinta(passa i, float lado)
{
    float4 c = i.cor * tex2D(_MainTex, i.uv); clip(c.a - _Corte);
    float3 n = normalize(i.n) * lado;
    if (_Balanca > 0.5 && _Balanca < 1.5 && i.uv.x > 0.5) c.rgb = Folhas(c.rgb, i.uv, i.w);
    if (_Balanca > 0.5 && _Balanca < 1.5) c.rgb = lerp(c.rgb, float3(0.9, 0.95, 1.0), _Neve * lerp(0.12, 0.92, smoothstep(0.3, 0.55, n.y)));
    else if (_Montanha < 1.5) c.rgb = lerp(c.rgb, float3(0.9, 0.95, 1.0), _Neve * 0.85 * smoothstep(0.5, 0.72, n.y) * smoothstep(138.0, 150.0, length(i.w.xz))); // telhados, pedras e muros lá fora também ficam brancos
    float raio = length(i.w.xz), campo = _Luta * _Nevoa.z * smoothstep(75.0, 77.0, raio) * (1.0 - smoothstep(128.0, 136.0, raio)); // no campo escuro da horda os bichos ficam bem acesos
    // beirada de luz do lado do sol ou da lua, para as formas saltarem do fundo
    float3 olho = normalize(_WorldSpaceCameraPos - i.w); float aro = smoothstep(0.62, 0.7, 1.0 - saturate(dot(n, olho))) * smoothstep(0.05, 0.3, dot(n, _SolDir.xyz)) * (_Balanca > 0.5 ? 0.35 : 1.0) * (1.0 - saturate(i.fundo / 420.0)); c.rgb *= 1.0 + aro * lerp(0.3, 0.7, _Nevoa.z);
    float3 r = c.rgb * Luz(n, i.w) * (1.0 + 1.5 * campo) + c.rgb * 0.22 * campo + _Emi.rgb;
    return float4(Bruma(r, i.fundo, i.w.y, _Montanha > 1.5 ? 0.28 : _Montanha > 0.5 ? 0.5 : 1.0), c.a);
}
