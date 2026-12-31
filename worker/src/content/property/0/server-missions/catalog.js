// 부동산 0단계 서버 임무. 기존 분류 ID, 제목, 시간을 유지한다.
export const propertyBaseCategory = [
  "property",
  "부동산",
  [
    [
      "housing",
      "주거",
      [
        [
          "housing-management",
          "주거 관리",
          [
            "주거 공간 관리",
            120
          ],
          [
            "시설 점검",
            60
          ]
        ],
        [
          "interior",
          "인테리어",
          [
            "인테리어 의뢰",
            4320
          ],
          [
            "가구 구성 의뢰",
            480
          ]
        ]
      ]
    ],
    [
      "real-estate",
      "부동산 거래",
      [
        [
          "brokerage",
          "부동산 중개",
          [
            "매물 상담",
            60
          ],
          [
            "계약 지원",
            180
          ]
        ],
        [
          "leasing",
          "임대 관리",
          [
            "임대 관리 의뢰",
            240
          ],
          [
            "임대 시설 점검",
            90
          ]
        ],
        ["industrial-property","산업·물류 부동산",["산업·물류 매물 조사",240]]
      ]
    ]
  ]
]
export const propertyExpansionRows = [
  [
    "property",
    "부동산",
    "housing",
    "주거",
    "apartment-management",
    "공동주택 관리",
    "공용부 시설 점검",
    120,
    "입주 지원",
    240
  ],
  [
    "property",
    "부동산",
    "real-estate",
    "부동산 거래",
    "commercial-property",
    "상업용 부동산",
    "상가 매물 상담",
    180,
    "사무실 임대 지원",
    240
  ],
  [
    "property",
    "부동산",
    "real-estate",
    "부동산 거래",
    "property-valuation",
    "부동산 감정",
    "주택 가치 검토",
    240,
    "상업용 건물 평가",
    1440
  ],
  [
    "property",
    "부동산",
    "real-estate",
    "부동산 거래",
    "land-management",
    "토지 관리",
    "토지 현황 조사",
    240,
    "토지 이용 검토",
    1440
  ]
]
