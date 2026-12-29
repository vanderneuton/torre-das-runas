Shader "Torre/Chapado"
{
    Properties
    {
        _MainTex ("Desenho", 2D) = "white" {}
        _Cor ("Cor", Color) = (1,1,1,1)
        [Enum(UnityEngine.Rendering.CullMode)] _Lados ("Lados", Float) = 2
        _ZW ("Escreve profundidade", Float) = 1
        _De ("Mistura", Float) = 1
        _Para ("Mistura do fundo", Float) = 0
        _OF ("Puxa para a frente", Float) = 0
        _OU ("Puxa para a frente 2", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry" }
        Pass
        {
            Cull [_Lados] ZWrite [_ZW] Blend [_De] [_Para] Offset [_OF], [_OU]
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            sampler2D _MainTex; float4 _Cor;
            struct entra { float4 vertex : POSITION; float4 color : COLOR; float2 uv : TEXCOORD0; };
            struct passa { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; float fundo : TEXCOORD1; float alto : TEXCOORD2; float4 cor : COLOR; };
            passa vert(entra v)
            {
                passa o; float3 w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; o.pos = mul(UNITY_MATRIX_VP, float4(w, 1.0));
                o.fundo = -mul(UNITY_MATRIX_V, float4(w, 1.0)).z; o.alto = w.y; o.uv = v.uv; o.cor = v.color * _Cor; return o;
            }
            float4 frag(passa i) : SV_Target { float4 c = i.cor * tex2D(_MainTex, i.uv); return float4(Bruma(c.rgb, i.fundo, i.alto, 1.0), c.a); }
            ENDCG
        }
    }
}
