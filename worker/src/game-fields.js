// MYON: editable field catalog. IDs are stable save references; durations are game examples, not real-world specifications.
// [category ID, label, [[group ID, label, [[field ID, label, [mission name, minutes], ...]]]]]
const catalog = [
  [
    "transport",
    "교통",
    [
      [
        "road",
        "도로 운송",
        [
          [
            "freight",
            "화물 운송",
            [
              "생활용품 운송",
              2
            ],
            [
              "식자재 운송",
              4
            ],
            [
              "산업 부품 운송",
              6
            ]
          ],
          [
            "taxi",
            "택시 운송",
            [
              "일반 여객 운송",
              5
            ],
            [
              "단거리 여객 운송",
              3
            ],
            [
              "장거리 여객 운송",
              15
            ]
          ],
          [
            "bus",
            "버스 운송",
            [
              "일반 여객 운송",
              15
            ],
            [
              "통근 수송",
              25
            ],
            [
              "단체 수송",
              40
            ]
          ],
          [
            "articulated-bus",
            "굴절버스 운송",
            [
              "대량 여객 수송",
              20
            ],
            [
              "통근 수송",
              35
            ],
            [
              "단체 수송",
              45
            ]
          ]
        ]
      ],
      [
        "rail",
        "철도 운송",
        [
          [
            "tram",
            "트램 운송",
            [
              "도심 여객 운송",
              20
            ],
            [
              "정기 여객 운송",
              35
            ]
          ],
          [
            "metro",
            "지하철 운송",
            [
              "여객 운송",
              30
            ],
            [
              "구간 운송",
              45
            ]
          ],
          [
            "rail-passenger",
            "철도 여객 운송",
            [
              "일반 여객 운송",
              60
            ],
            [
              "장거리 여객 운송",
              120
            ]
          ],
          [
            "rail-cargo",
            "철도 화물 운송",
            [
              "일반 화물 운송",
              90
            ],
            [
              "대량 화물 운송",
              180
            ]
          ]
        ]
      ],
      [
        "air",
        "항공 운송",
        [
          [
            "air-passenger",
            "항공 여객 운송",
            [
              "여객 운항",
              60
            ],
            [
              "장거리 운항",
              180
            ]
          ],
          [
            "air-cargo",
            "항공 화물 운송",
            [
              "항공 화물 운송",
              75
            ],
            [
              "장거리 화물 운송",
              240
            ]
          ]
        ]
      ],
      [
        "marine",
        "해상 운송",
        [
          [
            "sea-passenger",
            "선박 여객 운송",
            [
              "여객 운항",
              90
            ],
            [
              "장거리 여객 운항",
              240
            ]
          ],
          [
            "sea-cargo",
            "선박 화물 운송",
            [
              "화물 운항",
              120
            ],
            [
              "장거리 화물 운항",
              360
            ]
          ]
        ]
      ]
    ]
  ],
  [
    "trade",
    "유통",
    [
      [
        "retail",
        "소매",
        [
          [
            "online",
            "온라인 위탁판매",
            [
              "생활용품 판매",
              5
            ],
            [
              "의류 판매",
              10
            ],
            [
              "가구 판매",
              20
            ]
          ],
          [
            "shop",
            "매장 판매",
            [
              "상품 판매",
              10
            ],
            [
              "매장 주문 처리",
              20
            ]
          ]
        ]
      ],
      [
        "wholesale",
        "도매",
        [
          [
            "distribution",
            "상품 유통",
            [
              "생활용품 유통",
              20
            ],
            [
              "도매 주문 처리",
              35
            ]
          ],
          [
            "warehouse",
            "창고 운영",
            [
              "입고 처리",
              15
            ],
            [
              "출고 처리",
              20
            ]
          ]
        ]
      ]
    ]
  ],
  [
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
              15
            ],
            [
              "시설 점검",
              30
            ]
          ],
          [
            "interior",
            "인테리어",
            [
              "인테리어 의뢰",
              30
            ],
            [
              "가구 구성 의뢰",
              45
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
              30
            ],
            [
              "계약 지원",
              60
            ]
          ],
          [
            "leasing",
            "임대 관리",
            [
              "임대 관리 의뢰",
              30
            ],
            [
              "임대 시설 점검",
              40
            ]
          ]
        ]
      ]
    ]
  ],
  [
    "construction",
    "건설",
    [
      [
        "design",
        "설계",
        [
          [
            "architecture",
            "건축 설계",
            [
              "주택 설계 의뢰",
              60
            ],
            [
              "공간 설계 의뢰",
              90
            ]
          ],
          [
            "interior-design",
            "인테리어 설계",
            [
              "실내 설계 의뢰",
              45
            ],
            [
              "가구 구성 설계",
              60
            ]
          ]
        ]
      ],
      [
        "building",
        "시공",
        [
          [
            "building-work",
            "건축 공사",
            [
              "소규모 공사",
              120
            ],
            [
              "시설 시공",
              180
            ]
          ],
          [
            "renovation",
            "리모델링",
            [
              "공간 개선",
              60
            ],
            [
              "시설 보수",
              90
            ]
          ]
        ]
      ]
    ]
  ],
  [
    "industry",
    "산업",
    [
      [
        "manufacturing",
        "제조",
        [
          [
            "furniture",
            "가구 제조",
            [
              "책상 생산",
              30
            ],
            [
              "침대 생산",
              45
            ]
          ],
          [
            "clothing",
            "의류 제조",
            [
              "티셔츠 생산",
              20
            ],
            [
              "일반 의류 생산",
              30
            ]
          ],
          [
            "parts",
            "부품 제조",
            [
              "일반 부품 생산",
              30
            ],
            [
              "산업 부품 생산",
              45
            ]
          ]
        ]
      ],
      [
        "maintenance",
        "정비",
        [
          [
            "vehicle-maintenance",
            "차량 정비",
            [
              "기본 정비",
              30
            ],
            [
              "차량 수리",
              60
            ]
          ],
          [
            "equipment-maintenance",
            "설비 정비",
            [
              "설비 점검",
              30
            ],
            [
              "설비 수리",
              60
            ]
          ]
        ]
      ]
    ]
  ],
  [
    "services",
    "서비스",
    [
      [
        "business-services",
        "사업 지원",
        [
          [
            "advertising",
            "광고 대행",
            [
              "광고 의뢰 처리",
              15
            ],
            [
              "홍보 기획",
              30
            ]
          ],
          [
            "design-service",
            "상품 디자인",
            [
              "상품 디자인 의뢰",
              30
            ],
            [
              "브랜드 기획",
              60
            ]
          ]
        ]
      ],
      [
        "daily-services",
        "생활 서비스",
        [
          [
            "cleaning",
            "청소 서비스",
            [
              "공간 청소",
              20
            ],
            [
              "시설 청소",
              40
            ]
          ],
          [
            "repair",
            "생활 수리",
            [
              "가구 수리",
              20
            ],
            [
              "생활용품 수리",
              40
            ]
          ]
        ]
      ]
    ]
  ],
  [
    "food",
    "식품",
    [
      [
        "production",
        "식품 생산",
        [
          [
            "agriculture",
            "농업",
            [
              "작물 관리",
              60
            ],
            [
              "수확 준비",
              120
            ]
          ],
          [
            "food-processing",
            "식품 제조",
            [
              "식품 가공",
              30
            ],
            [
              "포장 작업",
              45
            ]
          ]
        ]
      ],
      [
        "food-service",
        "식품 서비스",
        [
          [
            "restaurant",
            "음식점",
            [
              "주문 처리",
              15
            ],
            [
              "단체 주문",
              40
            ]
          ]
        ]
      ]
    ]
  ],
  [
    "energy",
    "에너지",
    [
      [
        "power",
        "전력",
        [
          [
            "power-generation",
            "발전",
            [
              "발전 운영",
              60
            ],
            [
              "발전 설비 점검",
              90
            ]
          ],
          [
            "power-distribution",
            "배전",
            [
              "전력 공급",
              30
            ],
            [
              "배전 설비 점검",
              60
            ]
          ]
        ]
      ],
      [
        "water",
        "수자원",
        [
          [
            "water-supply",
            "수도 관리",
            [
              "수도 공급",
              30
            ],
            [
              "시설 점검",
              60
            ]
          ]
        ]
      ]
    ]
  ],
  [
    "technology",
    "기술",
    [
      [
        "information",
        "정보통신",
        [
          [
            "software",
            "소프트웨어",
            [
              "개발 의뢰",
              30
            ],
            [
              "기능 점검",
              45
            ]
          ],
          [
            "network",
            "통신 관리",
            [
              "통신 설비 점검",
              30
            ],
            [
              "연결 작업",
              60
            ]
          ]
        ]
      ],
      [
        "research",
        "연구",
        [
          [
            "product-research",
            "제품 연구",
            [
              "기초 연구",
              60
            ],
            [
              "제품 개선",
              90
            ]
          ]
        ]
      ]
    ]
  ],
  [
    "culture",
    "문화",
    [
      [
        "creative",
        "창작",
        [
          [
            "art",
            "미술",
            [
              "작품 제작 의뢰",
              30
            ],
            [
              "전시 준비",
              60
            ]
          ],
          [
            "publishing",
            "출판",
            [
              "출판 편집",
              30
            ],
            [
              "원고 검토",
              45
            ]
          ]
        ]
      ],
      [
        "education",
        "교육",
        [
          [
            "learning",
            "교육 서비스",
            [
              "교육 프로그램 운영",
              45
            ],
            [
              "학습 자료 준비",
              30
            ]
          ]
        ]
      ]
    ]
  ]
]
export const fieldCategories = catalog.map(([id,label,groups]) => ({id,label,groups:groups.map(([id,label,fields]) => ({id,label,fields:fields.map(([id,label,...missions]) => ({id,label,missions:missions.map(([title,minutes]) => ({title,durationMs:minutes*60000}))}))}))}))
export const gameFields = fieldCategories.flatMap(category => category.groups.flatMap(group => group.fields.map(field => ({...field,categoryId:category.id,groupId:group.id}))))
export const getGameField = id => gameFields.find(field => field.id === id)
