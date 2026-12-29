// O raio do cristal: miolo branco, cor chapada, contorno preto e duas fitas de energia enroladas
Shader "Torre/Raio"
{
    Properties { _Cor ("Cor", Color) = (0.07,0.66,1,1) _Clara ("Cor clara", Color) = (0.62,0.93,1,1) _T ("Tempo", Float) = 0 _K ("Força", Float) = 1 }
    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent+26" }
        Pass
        {
            Cull Off ZWrite Off Blend SrcAlpha OneMinusSrcAlpha
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            float4 _Cor, _Clara; float _T, _K;
            struct entra { float4 vertex : POSITION; float2 uv : TEXCOORD0; };
            struct passa { float4 pos : SV_POSITION; float2 q : TEXCOORD0; };
            passa vert(entra v) { passa o; o.pos = mul(UNITY_MATRIX_VP, mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0))); o.q = v.uv; return o; }
            void Faixa(inout float4 c, float w, float d, float3 cor) { float m = 1.0 - smoothstep(-w, w, d); c.rgb = lerp(c.rgb, cor, m); c.a = max(c.a, m); }
            float4 frag(passa i) : SV_Target
            {
                float s = i.q.x, v = i.q.y, a = abs(v), w = fwidth(v) * 0.75 + 1e-4;
                float pulso = pow(0.5 + 0.5 * sin(s * 0.42 - _T * 11.0), 5.0); // energia correndo do cristal para o inimigo
                float r = 1.0 + 0.09 * sin(s * 1.1 - _T * 15.0 + v) + 0.05 * sin(s * 2.7 - _T * 27.0) + 0.38 * pulso;
                float3 preto = float3(0.035, 0.03, 0.07); float4 c = float4(_Cor.rgb, 0.42 * (1.0 - smoothstep(r, 2.6, a)));
                float f = s * 0.75 - _T * 8.0, h1 = sin(f) * 1.5, h2 = -h1, fr = cos(f), e = 0.23, t1 = fr > 0.0 ? h2 : h1, frente = fr > 0.0 ? h1 : h2;
                Faixa(c, w, abs(v - t1) - e - 0.2, preto); Faixa(c, w, abs(v - t1) - e, _Cor.rgb);
                Faixa(c, w, a - r - 0.26, preto); Faixa(c, w, a - r, _Cor.rgb); Faixa(c, w, a - r * 0.66, _Clara.rgb); Faixa(c, w, a - r * (0.3 + 0.2 * pulso), float3(1.0, 1.0, 1.0));
                Faixa(c, w, abs(v - frente) - e - 0.17, preto); Faixa(c, w, abs(v - frente) - e, _Clara.rgb);
                return float4(c.rgb, c.a * _K * smoothstep(0.0, 1.5, s));
            }
            ENDCG
        }
    }
}
