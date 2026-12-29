#include "Torre.cginc"
sampler2D _MainTex; float4 _Cor, _Emi; float _Corte, _Balanca, _Montanha;
float _Pisca; // clarão de quem levou um golpe (posto peça por peça; fora da batalha é zero)
struct entra { float4 vertex : POSITION; float3 normal : NORMAL; float4 color : COLOR; float2 uv : TEXCOORD0; float3 pe : TEXCOORD1; };
struct passa { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float2 uv : TEXCOORD1; float3 w : TEXCOORD2; float fundo : TEXCOORD3; float4 cor : COLOR; };
passa vert(entra v)
{
    passa o; float3 w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; if (_Balanca > 0.5) w = Balanco(w, v.pe);
    o.pos = mul(UNITY_MATRIX_VP, float4(w, 1.0)); o.fundo = -mul(UNITY_MATRIX_V, float4(w, 1.0)).z;
    o.n = UnityObjectToWorldNormal(v.normal); o.uv = v.uv; o.w = w; o.cor = v.color * _Cor; o.cor.rgb *= 1.0 + 2.4 * _Pisca; return o;
}
float4 Pinta(passa i, float lado)
{
    float4 c = i.cor * tex2D(_MainTex, i.uv); clip(c.a - _Corte);
    float3 n = normalize(i.n) * lado;
    float3 r = c.rgb * Luz(n, i.w) + _Emi.rgb;
    return float4(Bruma(r, i.fundo, i.w.y, _Montanha > 0.5 ? 0.5 : 1.0), c.a);
}
