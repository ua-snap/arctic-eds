<template>
  <!--
    The frost depth calculation, step by step, for the baseline and each
    scenario's median projection. The equations are MathML, so they're set
    as math (italic variables, stacked fractions, radicals) and read as math
    by screen readers. Always imperial: the UFC 3-130-06 constants assume it.
  -->
  <details class="chart-table frost-depth-calculation">
    <summary class="has-text-weight-semibold">Show the calculation</summary>
    <div class="frost-depth-calculation-text">
      <p>
        The calculation follows UFC 3-130-06 in imperial units. The soil terms
        depend only on the inputs, so they are the same for every projection:
      </p>
      <ul class="frost-depth-equations frost-depth-soil-terms">
        <li>
          <math>
            <mi>L</mi>
            <mo>=</mo>
            <mn>144</mn>
            <msub><mi>γ</mi><mi mathvariant="normal">d</mi></msub>
            <mi>w</mi>
          </math>
          <math>
            <mo>=</mo>
            <mn>144</mn>
            <mo>×</mo>
            <mn>{{ soil.weight }}</mn>
            <mo>×</mo>
            <mn>{{ soil.w }}</mn>
          </math>
          <math>
            <mo>=</mo>
            <mn>{{ soil.L }}</mn>
            <mtext>&#x2009;BTU/ft³</mtext>
          </math>
        </li>
        <li>
          <math>
            <mi>c</mi>
            <mo>=</mo>
            <msub><mi>γ</mi><mi mathvariant="normal">d</mi></msub>
            <mo stretchy="false">(</mo>
            <mn>0.17</mn>
            <mo>+</mo>
            <mn>0.75</mn>
            <mi>w</mi>
            <mo stretchy="false">)</mo>
          </math>
          <math>
            <mo>=</mo>
            <mn>{{ soil.weight }}</mn>
            <mo>×</mo>
            <mo stretchy="false">(</mo>
            <mn>0.17</mn>
            <mo>+</mo>
            <mn>0.75</mn>
            <mo>×</mo>
            <mn>{{ soil.w }}</mn>
            <mo stretchy="false">)</mo>
          </math>
          <math>
            <mo>=</mo>
            <mn>{{ soil.c }}</mn>
            <mtext>&#x2009;BTU/(ft³·°F)</mtext>
          </math>
        </li>
      </ul>
      <p>Then, for each projection:</p>
      <ul class="frost-depth-equations">
        <li>
          <math>
            <mi>F</mi>
            <mo>=</mo>
            <mover><mi>F</mi><mo stretchy="true">&#x2015;</mo></mover>
            <mo>+</mo>
            <mn>1.5</mn>
            <mi>s</mi>
          </math>
        </li>
        <li>
          <math>
            <mi>n</mi>
            <mi>F</mi>
            <mo>=</mo>
            <msub><mi>n</mi><mi>FI</mi></msub>
            <mi>F</mi>
          </math>
          <math>
            <mo>=</mo>
            <mn>{{ soil.nFreezing }}</mn>
            <mi>F</mi>
          </math>
        </li>
        <li>
          <math>
            <msub><mi>v</mi><mi mathvariant="normal">s</mi></msub>
            <mo>=</mo>
            <mfrac>
              <mrow><mi>n</mi><mi>F</mi></mrow>
              <mi>d</mi>
            </mfrac>
          </math>
          <math>
            <mo>=</mo>
            <mfrac>
              <mrow><mi>n</mi><mi>F</mi></mrow>
              <mn>{{ soil.days }}</mn>
            </mfrac>
          </math>
        </li>
        <li>
          <math>
            <msub><mi>v</mi><mi mathvariant="normal">o</mi></msub>
            <mo>=</mo>
            <msub><mi>n</mi><mi mathvariant="normal">T</mi></msub>
            <mrow>
              <mo>|</mo>
              <msub><mi>T</mi><mi mathvariant="normal">m</mi></msub>
              <mo>−</mo>
              <mn>32</mn>
              <mo>|</mo>
            </mrow>
          </math>
          <math>
            <mo>=</mo>
            <mn>{{ soil.nTemperature }}</mn>
            <mo>×</mo>
            <mrow>
              <mo>|</mo>
              <msub><mi>T</mi><mi mathvariant="normal">m</mi></msub>
              <mo>−</mo>
              <mn>32</mn>
              <mo>|</mo>
            </mrow>
          </math>
        </li>
        <li>
          <math>
            <mi>α</mi>
            <mo>=</mo>
            <mfrac>
              <msub><mi>v</mi><mi mathvariant="normal">o</mi></msub>
              <msub><mi>v</mi><mi mathvariant="normal">s</mi></msub>
            </mfrac>
            <mo separator="true">,</mo>
          </math>
          <math class="frost-depth-quad">
            <mi>μ</mi>
            <mo>=</mo>
            <mfrac>
              <mrow>
                <msub><mi>v</mi><mi mathvariant="normal">s</mi></msub>
                <mi>c</mi>
              </mrow>
              <mi>L</mi>
            </mfrac>
          </math>
        </li>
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
        <li>
          <math>
            <mi>X</mi>
            <mo>=</mo>
            <mi>λ</mi>
            <msqrt>
              <mfrac>
                <mrow>
                  <mn>48</mn>
                  <mi>k</mi>
                  <mi>n</mi>
                  <mi>F</mi>
                </mrow>
                <mi>L</mi>
              </mfrac>
            </msqrt>
          </math>
          <math>
            <mo>=</mo>
            <mi>λ</mi>
            <msqrt>
              <mfrac>
                <mrow>
                  <mn>48</mn>
                  <mo>×</mo>
                  <mn>{{ soil.k }}</mn>
                  <mo>×</mo>
                  <mi>n</mi>
                  <mi>F</mi>
                </mrow>
                <mi>L</mi>
              </mfrac>
            </msqrt>
          </math>
        </li>
      </ul>
      <p>
        where <math><mi>F</mi></math> is the design freezing index (°F·days),
        from the mean
        <math
          ><mover><mi>F</mi><mo stretchy="true">&#x2015;</mo></mover></math
        >
        and standard deviation <math><mi>s</mi></math> of the annual freezing
        indices in the period;
        <math
          ><msub><mi>T</mi><mi mathvariant="normal">m</mi></msub></math
        >
        the mean annual air temperature (°F) over every year of the period;
        <math><mi>d</mi></math> the freezing season length (days);
        <math><mi>k</mi></math> the average of the frozen and unfrozen thermal
        conductivities (BTU/(hr·ft·°F)); and <math><mi>X</mi></math> the frost
        depth (ft). The equation for <math><mi>ξ</mi></math> has no closed-form
        solution, so it is solved numerically. This is the exact solution for a
        soil whose frozen and unfrozen properties are the same, and it
        reproduces the λ chart in TM 5-852-6.
      </p>
    </div>
    <div v-scroll-region class="table-container frost-depth-steps">
      <table class="table is-narrow">
        <caption>
          {{
            caption
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col"><span class="is-sr-only">Step</span></th>
            <th
              v-for="col in columns"
              :key="col.key"
              scope="col"
              class="has-text-right"
              :data-column="col.key"
            >
              {{ col.label }}<br />{{ col.detail }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(step, r) in STEPS" :key="step.key" :data-step="step.key">
            <th scope="row" class="has-text-weight-normal">
              <template v-if="step.label">{{ step.label }}, </template>
              <math>
                <mover v-if="step.bar">
                  <mi>{{ step.symbol }}</mi>
                  <mo stretchy="true">&#x2015;</mo>
                </mover>
                <template v-else-if="step.sub">
                  <msub>
                    <mi>{{ step.symbol }}</mi>
                    <mi mathvariant="normal">{{ step.sub }}</mi>
                  </msub>
                </template>
                <template v-else>
                  <mi v-for="part in step.symbol" :key="part">{{ part }}</mi>
                </template>
              </math>
              <template v-if="step.unit"> ({{ step.unit }})</template>
            </th>
            <td v-for="col in columns" :key="col.key" class="has-text-right">
              {{ col.cells[r] }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p
      v-for="note in notes"
      :key="note"
      class="chart-note frost-depth-calculation-note"
    >
      {{ note }}
    </p>
  </details>
</template>

<script setup>
defineProps({
  // The inputs as the equations show them: { weight, w, L, c, days, k,
  // nFreezing, nTemperature }, formatted.
  soil: Object,
  // [{ key, label, detail, cells }], cells in the order of STEPS.
  columns: Array,
  notes: Array,
  caption: String,
})

// The table's rows, in the order of the equations above it.
const STEPS = [
  {
    key: 'fimean',
    label: 'Mean freezing index',
    symbol: 'F',
    bar: true,
    unit: '°F·days',
  },
  {
    key: 'fisd',
    label: 'Standard deviation',
    symbol: 's',
    unit: '°F·days',
  },
  { key: 'fi', label: 'Design freezing index', symbol: 'F', unit: '°F·days' },
  {
    key: 'nfi',
    label: 'Surface freezing index',
    symbol: 'nF',
    unit: '°F·days',
  },
  {
    key: 'maat',
    label: 'Mean annual air temperature',
    symbol: 'T',
    sub: 'm',
    unit: '°F',
  },
  {
    key: 'vs',
    label: 'Surface temperature below freezing',
    symbol: 'v',
    sub: 's',
    unit: '°F',
  },
  {
    key: 'vo',
    label: 'Mean annual temperature from freezing',
    symbol: 'v',
    sub: 'o',
    unit: '°F',
  },
  { key: 'alpha', label: 'Thermal ratio', symbol: 'α' },
  { key: 'mu', label: 'Fusion parameter', symbol: 'μ' },
  { key: 'lambda', label: 'Correction coefficient', symbol: 'λ' },
  { key: 'depth', label: 'Frost depth', symbol: 'X', unit: 'ft' },
]
</script>
