// A cúpula de mana que cobre o mago quando chove
Shader "Torre/GuardaChuva"
{
    Properties { _K ("Força", Float) = 1 }
    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" }
        Pass
        {
            Cull Off ZWrite Off Blend SrcAlpha OneMinusSrcAlpha
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            float _K;
            struct entra { float4 vertex : POSITION; };
            struct passa { float4 pos : SV_POSITION; float3 p : TEXCOORD0; float3 n : TEXCOORD1; };
            passa vert(entra v) { passa o; o.p = v.vertex.xyz; o.n = mul((float3x3)UNITY_MATRIX_V, UnityObjectToWorldNormal(v.vertex.xyz)); o.pos = mul(UNITY_MATRIX_VP, mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0))); return o; }
            float4 frag(passa i) : SV_Target
            {
                float t = _Vento.x, a = atan2(i.p.z, i.p.x + 0.00001), h = i.p.y, rim = 1.0 - abs(normalize(i.n).z), rib = smoothstep(0.92, 1.0, abs(sin(a * 4.0 + t * 0.6)));
                float faixa = (1.0 - smoothstep(0.0, 0.03, abs(h - 0.17))) + (1.0 - smoothstep(0.0, 0.04, abs(h - 0.55 - 0.03 * sin(a * 8.0 + t * 3.0))));
                float3 c = lerp(float3(0.45, 0.95, 0.9), float3(0.85, 1.0, 1.0), 0.5 + 0.5 * sin(h * 18.0 - t * 4.0)); return float4(c, saturate((0.12 + 0.35 * rim + 0.5 * rib + 0.6 * faixa) * _K));
            }
            ENDCG
        }
    }
}
