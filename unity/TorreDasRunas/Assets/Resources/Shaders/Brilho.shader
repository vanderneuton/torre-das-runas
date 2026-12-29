// Luzinhas que sempre olham para a câmera (chamas, halo do cristal, orbes de mana)
Shader "Torre/Brilho"
{
    Properties { _MainTex ("Desenho", 2D) = "white" {} _Cor ("Cor", Color) = (1,1,1,1) }
    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" }
        Pass
        {
            Cull Off ZWrite Off Blend SrcAlpha One
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            sampler2D _MainTex; float4 _Cor;
            struct entra { float4 vertex : POSITION; float2 uv : TEXCOORD0; };
            struct passa { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; };
            passa vert(entra v)
            {
                passa o; float3 m = mul(UNITY_MATRIX_V, mul(unity_ObjectToWorld, float4(0.0, 0.0, 0.0, 1.0))).xyz;
                float2 t = float2(length(mul((float3x3)unity_ObjectToWorld, float3(1.0, 0.0, 0.0))), length(mul((float3x3)unity_ObjectToWorld, float3(0.0, 1.0, 0.0))));
                m.xy += v.vertex.xy * t; o.pos = mul(UNITY_MATRIX_P, float4(m, 1.0)); o.uv = v.uv; return o;
            }
            float4 frag(passa i) : SV_Target { return tex2D(_MainTex, i.uv) * _Cor; }
            ENDCG
        }
    }
}
