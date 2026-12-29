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
float4 Pinta(passa i, float lado)
{
    float4 c = i.cor * tex2D(_MainTex, i.uv); clip(c.a - _Corte);
    float3 n = normalize(i.n) * lado;
    if (_Balanca > 0.5 && _Balanca < 1.5) c.rgb = lerp(c.rgb, float3(0.9, 0.95, 1.0), _Neve * lerp(0.12, 0.92, smoothstep(0.3, 0.55, n.y)));
    float3 r = c.rgb * Luz(n, i.w) + _Emi.rgb;
    return float4(Bruma(r, i.fundo, i.w.y, _Montanha > 0.5 ? 0.5 : 1.0), c.a);
}
