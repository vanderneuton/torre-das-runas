Shader "Torre/Contorno"
{
    Properties { _Teto ("Distância que engrossa", Float) = 60 _Balanca ("Vento", Float) = 0 }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry+1" }
        Pass
        {
            Cull Front
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Contorno.cginc"
            ENDCG
        }
    }
}
