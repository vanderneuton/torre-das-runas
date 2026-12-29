// Anéis, colunas, raios, círculos de runas e clarões: cor chapada, sem luz nem névoa
Shader "Torre/Magia"
{
    Properties
    {
        _MainTex ("Desenho", 2D) = "white" {}
        _Cor ("Cor", Color) = (1,1,1,1)
        _De ("Mistura", Float) = 5
        _Para ("Mistura do fundo", Float) = 10
        _ZT ("Profundidade", Float) = 4
    }
    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" }
        Pass
        {
            Cull Off ZWrite Off ZTest [_ZT] Blend [_De] [_Para]
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            sampler2D _MainTex; float4 _Cor;
            struct entra { float4 vertex : POSITION; float4 color : COLOR; float2 uv : TEXCOORD0; };
            struct passa { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; float4 cor : COLOR; };
            passa vert(entra v) { passa o; o.pos = mul(UNITY_MATRIX_VP, mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0))); o.uv = v.uv; o.cor = v.color * _Cor; return o; }
            float4 frag(passa i) : SV_Target { return i.cor * tex2D(_MainTex, i.uv); }
            ENDCG
        }
    }
}
