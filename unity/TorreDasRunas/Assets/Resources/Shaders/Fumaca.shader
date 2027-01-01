// A névoa da horda: cobre tudo da beira da mata para fora, em bancos roxos que se mexem, e solta línguas para dentro do campo, de onde os bichos saem
Shader "Torre/Fumaca"
{
    Properties
    {
        _K ("Quanto", Float) = 1
        _T ("Tempo", Float) = 0
        _Beira ("Beira da mata", Float) = 131
    }
    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" }
        Pass
        {
            Cull Off ZWrite Off ZTest LEqual Blend SrcAlpha OneMinusSrcAlpha
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            float _K, _T, _Beira;
            struct entra { float4 vertex : POSITION; };
            struct passa { float4 pos : SV_POSITION; float3 w : TEXCOORD0; };
            passa vert(entra v) { passa o; o.w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; o.pos = mul(UNITY_MATRIX_VP, float4(o.w, 1.0)); return o; }
            // rolos redondos: a distância até o centro mais perto de uma grade torta, em dois tamanhos
            float Rolos(float2 p, float t)
            {
                float2 g = floor(p), f = p - g; float d = 0.0;
                for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++)
                {
                    float2 o = float2(j, k); float h = RuidoH(g + o + 3.0), u = RuidoH(g + o + 41.0); float2 c = o + 0.5 + 0.28 * float2(sin(t * (0.5 + h) + h * 40.0), cos(t * (0.4 + u) + u * 40.0)); float r = 0.62 + 0.24 * h;
                    d = max(d, 1.0 - length(f - c) / r);
                }
                return d;
            }
            // quanta névoa há neste ponto (0 nada, 1 fechada): a beira é torta e avança e recua
            float Banco(float2 p, float t)
            {
                float r = length(p), lingua = (RuidoN(p * 0.028 + float2(t * 0.05, -t * 0.04)) - 0.5) * 46.0 + (RuidoN(p * 0.07 - t * 0.07) - 0.5) * 16.0;
                return smoothstep(-24.0, 20.0, r - _Beira - 2.0 + lingua + (1.0 - _K) * 40.0);
            }
            float4 frag(passa i) : SV_Target
            {
                float2 p = i.w.xz; float t = _T, b = Banco(p, t); if (b < 0.004) discard;
                float2 q = p - normalize(p) * -t * 1.3 + 7.0 * float2(RuidoN(p * 0.04 + t * 0.1) - 0.5, RuidoN(p * 0.04 + 30.0 - t * 0.09) - 0.5);
                float a = 0.8 * Rolos(q / 30.0, t * 0.7) + 0.2 * Rolos(q / 13.0 + 9.0, t), luz = 0.8 * Rolos((q + float2(-3.5, 3.5)) / 30.0, t * 0.7) + 0.2 * Rolos((q + float2(-3.5, 3.5)) / 13.0 + 9.0, t) - a;
                float fora = saturate((length(p) - _Beira) / 90.0), w = max(fwidth(a), 0.01);
                float3 c = lerp(float3(0.37, 0.16, 0.34), float3(0.19, 0.13, 0.32), fora); // roxo avermelhado na beira, azulado ao longe
                c *= 0.72 + 0.5 * smoothstep(0.1, 0.62, a); c += float3(0.1, 0.06, 0.15) * smoothstep(0.0, 0.16, -luz) * smoothstep(0.15, 0.55, a); c *= 1.0 - 0.3 * smoothstep(0.02, 0.1, luz);
                c += float3(0.35, 0.05, 0.1) * (1.0 - smoothstep(0.0, 0.55, abs(b - 0.45))) * 0.35; // brasa por dentro da beira
                float alfa = b * lerp(0.62, 0.93, smoothstep(0.12, 0.5, a)) * saturate(_K * 1.2); return float4(c, alfa * (1.0 - smoothstep(520.0, 660.0, length(p))));
            }
            ENDCG
        }
    }
}
