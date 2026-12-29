// MYON: editable field catalog. IDs are stable save references; durations are game examples, not real-world specifications.
import { expansionRows } from './game-fields-expansion.js'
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
              90
            ],
            [
              "식자재 운송",
              180
            ],
            [
              "산업 부품 운송",
              360
            ]
          ],
          [
            "taxi",
            "택시 운송",
            [
              "일반 여객 운송",
              25
            ],
            [
              "단거리 여객 운송",
              12
            ],
            [
              "장거리 여객 운송",
              90
            ]
          ],
          [
            "bus",
            "버스 운송",
            [
              "일반 여객 운송",
              60
            ],
            [
              "통근 수송",
              90
            ],
            [
              "단체 수송",
              180
            ]
          ],
          [
            "articulated-bus",
            "굴절버스 운송",
            [
              "대량 여객 수송",
              75
            ],
            [
              "통근 수송",
              120
            ],
            [
              "단체 수송",
              180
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
              40
            ],
            [
              "정기 여객 운송",
              60
            ]
          ],
          [
            "metro",
            "지하철 운송",
            [
              "여객 운송",
              60
            ],
            [
              "구간 운송",
              90
            ]
          ],
          [
            "rail-passenger",
            "철도 여객 운송",
            [
              "일반 여객 운송",
              120
            ],
            [
              "장거리 여객 운송",
              300
            ]
          ],
          [
            "rail-cargo",
            "철도 화물 운송",
            [
              "일반 화물 운송",
              360
            ],
            [
              "대량 화물 운송",
              720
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
              120
            ],
            [
              "장거리 운항",
              600
            ]
          ],
          [
            "air-cargo",
            "항공 화물 운송",
            [
              "항공 화물 운송",
              180
            ],
            [
              "장거리 화물 운송",
              720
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
              240
            ],
            [
              "장거리 여객 운항",
              1440
            ]
          ],
          [
            "sea-cargo",
            "선박 화물 운송",
            [
              "화물 운항",
              1440
            ],
            [
              "장거리 화물 운항",
              10080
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
              120
            ],
            [
              "의류 판매",
              240
            ],
            [
              "가구 판매",
              480
            ]
          ],
          [
            "shop",
            "매장 판매",
            [
              "상품 판매",
              30
            ],
            [
              "매장 주문 처리",
              120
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
              240
            ],
            [
              "도매 주문 처리",
              480
            ]
          ],
          [
            "warehouse",
            "창고 운영",
            [
              "입고 처리",
              60
            ],
            [
              "출고 처리",
              90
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
              10080
            ],
            [
              "공간 설계 의뢰",
              4320
            ]
          ],
          [
            "interior-design",
            "인테리어 설계",
            [
              "실내 설계 의뢰",
              2880
            ],
            [
              "가구 구성 설계",
              1440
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
              10080
            ],
            [
              "시설 시공",
              20160
            ]
          ],
          [
            "renovation",
            "리모델링",
            [
              "공간 개선",
              4320
            ],
            [
              "시설 보수",
              1440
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
              480
            ],
            [
              "침대 생산",
              720
            ]
          ],
          [
            "clothing",
            "의류 제조",
            [
              "티셔츠 생산",
              60
            ],
            [
              "일반 의류 생산",
              240
            ]
          ],
          [
            "parts",
            "부품 제조",
            [
              "일반 부품 생산",
              120
            ],
            [
              "산업 부품 생산",
              480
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
              60
            ],
            [
              "차량 수리",
              240
            ]
          ],
          [
            "equipment-maintenance",
            "설비 정비",
            [
              "설비 점검",
              60
            ],
            [
              "설비 수리",
              360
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
              480
            ],
            [
              "홍보 기획",
              1440
            ]
          ],
          [
            "design-service",
            "상품 디자인",
            [
              "상품 디자인 의뢰",
              1440
            ],
            [
              "브랜드 기획",
              4320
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
              90
            ],
            [
              "시설 청소",
              240
            ]
          ],
          [
            "repair",
            "생활 수리",
            [
              "가구 수리",
              60
            ],
            [
              "생활용품 수리",
              120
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
              480
            ],
            [
              "수확 준비",
              1440
            ]
          ],
          [
            "food-processing",
            "식품 제조",
            [
              "식품 가공",
              180
            ],
            [
              "포장 작업",
              120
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
              25
            ],
            [
              "단체 주문",
              120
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
              480
            ],
            [
              "발전 설비 점검",
              240
            ]
          ],
          [
            "power-distribution",
            "배전",
            [
              "전력 공급",
              240
            ],
            [
              "배전 설비 점검",
              120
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
              240
            ],
            [
              "시설 점검",
              120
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
              2880
            ],
            [
              "기능 점검",
              240
            ]
          ],
          [
            "network",
            "통신 관리",
            [
              "통신 설비 점검",
              90
            ],
            [
              "연결 작업",
              240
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
              10080
            ],
            [
              "제품 개선",
              4320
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
              4320
            ],
            [
              "전시 준비",
              2880
            ]
          ],
          [
            "publishing",
            "출판",
            [
              "출판 편집",
              2880
            ],
            [
              "원고 검토",
              720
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
              90
            ],
            [
              "학습 자료 준비",
              240
            ]
          ]
        ]
      ]
    ]
  ]
]
// Append without renaming or removing any existing category, group, mission or field.
for(const [categoryId,categoryLabel,groupId,groupLabel,fieldId,label,...missions] of expansionRows){
 let category=catalog.find(c=>c[0]===categoryId)
 if(!category){category=[categoryId,categoryLabel,[]];catalog.push(category)}
 let group=category[2].find(g=>g[0]===groupId)
 if(!group){group=[groupId,groupLabel,[]];category[2].push(group)}
 const pairs=[]
 for(let i=0;i<missions.length;i+=2)pairs.push([missions[i],missions[i+1]])
 group[2].push([fieldId,label,...pairs])
}
export const fieldCategories = catalog.map(([id,label,groups]) => ({id,label,groups:groups.map(([id,label,fields]) => ({id,label,fields:fields.map(([id,label,...missions]) => ({id,label,missions:missions.map(([title,minutes]) => ({title,durationMs:minutes*60000}))}))}))}))
export const gameFields = fieldCategories.flatMap(category => category.groups.flatMap(group => group.fields.map(field => ({...field,categoryId:category.id,groupId:group.id}))))
const fieldIndex=new Map(gameFields.map(field=>[field.id,field]))
export const getGameField = id => fieldIndex.get(id)
