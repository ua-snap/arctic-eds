<template>
  <!--
    The correction coefficient λ and the equation for ξ, as two list items
    for a .frost-depth-equations list. Shared by the report's frost depth
    calculation and the Guidance write-up.
  -->
  <li>
    <math>
      <mi>λ</mi>
      <mo>=</mo>
      <mi>ξ</mi>
      <msqrt>
        <mfrac>
          <mn>2</mn>
          <mi>μ</mi>
        </mfrac>
      </msqrt>
      <mo separator="true">,</mo>
    </math>
    <span class="frost-depth-quad"
      >where <math><mi>ξ</mi></math> solves</span
    >
  </li>
  <li>
    <math>
      <mfrac>
        <msup>
          <mi>e</mi>
          <mrow>
            <mo>−</mo>
            <msup><mi>ξ</mi><mn>2</mn></msup>
          </mrow>
        </msup>
        <mrow>
          <mi>erf</mi>
          <mo lspace="0" rspace="0">&#x2061;</mo>
          <mspace width="0.1667em" />
          <mi>ξ</mi>
        </mrow>
      </mfrac>
      <mo>−</mo>
      <mi>α</mi>
      <mfrac>
        <msup>
          <mi>e</mi>
          <mrow>
            <mo>−</mo>
            <msup><mi>ξ</mi><mn>2</mn></msup>
          </mrow>
        </msup>
        <mrow>
          <mi>erfc</mi>
          <mo lspace="0" rspace="0">&#x2061;</mo>
          <mspace width="0.1667em" />
          <mi>ξ</mi>
        </mrow>
      </mfrac>
    </math>
    <math>
      <mo>=</mo>
      <mfrac>
        <mrow>
          <msqrt><mi>π</mi></msqrt>
          <mi>ξ</mi>
        </mrow>
        <mi>μ</mi>
      </mfrac>
    </math>
  </li>
</template>
