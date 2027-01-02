Shader "Torre/Grama"
{
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry" }
        Pass
        {
            Cull Off
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            struct entra { float4 vertex : POSITION; float4 color : COLOR; float4 pe : TEXCOORD0; }; // pe: x e z do tufo, altura da folha, sorteio
            struct passa { float4 pos : SV_POSITION; float3 w : TEXCOORD0; float2 f : TEXCOORD1; float4 cor : COLOR; };
            passa vert(entra v)
            {
                passa o; float2 pe = v.pe.xy; float dist = distance(_WorldSpaceCameraPos, float3(pe.x, 0.0, pe.y));
                float fica = lerp(1.0, 0.22, saturate((dist - 80.0) / 110.0)), s = smoothstep(0.0, 0.1, fica * 1.1 - v.pe.w) * (1.0 + dist * 0.002);
                float3 p = (v.vertex.xyz - float3(pe.x, 0.0, pe.y)) * s; float h = max(p.y, 0.0); h *= 0.55 + h * 0.35;
                float2 dir = float2(0.94, -0.34); float f = dot(pe, dir) * 0.2 - _Vento.x * 1.9;
                float w = (0.2 * sin(f) + 0.09 * sin(f * 2.3 + pe.y)) * (0.6 + 0.4 * sin(_Vento.x * 0.37 + pe.x * 0.04)) * (1.0 + 1.6 * _Vento.y);
                float r = length(pe) + 0.001, b = _Vento.z * exp(-r * 0.045) * 0.7; p.xz += (dir * w + pe / r * b) * h; p.y -= b * h * 0.25;
                float3 m = float3(p.x + pe.x, p.y + 0.04, p.z + pe.y); float tinta = 1.0 - step(0.06, v.color.g);
                float3 vista = mul(UNITY_MATRIX_V, float4(m, 1.0)).xyz; o.pos = mul(UNITY_MATRIX_P, float4(vista, 1.0));
                if (tinta > 0.5) { float4 a = mul(UNITY_MATRIX_P, float4(vista + normalize(vista) * 1.4, 1.0)); o.pos.z = a.z / a.w * o.pos.w; } // o contorno fica um pouco atrás da folha
                float3 c = v.color.rgb;
                if (c.b > 0.95) { float q = frac(v.pe.w * 91.7) * 5.0; c = q < 1.0 ? float3(1.0, 0.96, 0.86) : (q < 2.0 ? float3(1.0, 0.62, 0.1) : (q < 3.0 ? float3(1.0, 0.16, 0.42) : (q < 4.0 ? float3(0.42, 0.2, 1.0) : float3(1.0, 0.86, 0.9)))); }
                else if (tinta < 0.5) c *= 0.92 + 0.16 * frac(v.pe.w * 57.3);
                o.w = m; o.f = float2(-vista.z, tinta); o.cor = float4(c, v.pe.z); return o;
            }
            float4 frag(passa i) : SV_Target
            {
                float3 c = i.cor.rgb; if (i.f.y < 0.5) c *= (i.cor.a < 0.16 ? 0.88 : 1.0) * (1.0 - 0.3 * _Luta); if (i.f.y < 0.5) c *= lerp(Sombreia(i.w.xz), float3(1.0, 1.0, 1.0), 0.25); if (i.f.y < 0.5) c = lerp(c, float3(0.86, 0.92, 1.0), _Neve * (i.cor.a > 0.3 ? 0.9 : 0.6));
                return float4(Bruma(c * Luz(float3(0.0, 1.0, 0.0), i.w), i.f.x, i.w.y, 1.0), 1.0);
            }
            ENDCG
        }
    }
}
