#include "Torre.cginc"
float _Teto, _Balanca;
struct entra { float4 vertex : POSITION; float4 tangent : TANGENT; float3 pe : TEXCOORD1; };
struct passa { float4 pos : SV_POSITION; float fundo : TEXCOORD0; float alto : TEXCOORD1; };
passa vert(entra v)
{
    passa o; float3 w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; if (_Balanca > 0.5) w = Balanco(w, v.pe);
    float3 n = normalize(mul((float3x3)UNITY_MATRIX_V, UnityObjectToWorldNormal(v.tangent.xyz)));
    float3 m = mul(UNITY_MATRIX_V, float4(w, 1.0)).xyz; float f = -m.z;
    float tam = length(mul((float3x3)unity_ObjectToWorld, float3(0.0, 1.0, 0.0))); // some junto com a peça que encolhe
    m += n * 0.0042 * min(f, _Teto) * smoothstep(0.002, 0.02, tam);
    o.pos = mul(UNITY_MATRIX_P, float4(m, 1.0)); o.fundo = f; o.alto = w.y; return o;
}
float4 frag(passa i) : SV_Target { return float4(Bruma(float3(0.04, 0.035, 0.07), i.fundo, i.alto, 1.0), 1.0); }
