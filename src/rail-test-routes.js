// Preset fictional routes for the MYON railway lab, stored as game data.
// Coordinates correspond to the 2:1 isometric screen grid. No construction UI.
export const RAIL_TEST_ROUTES=[
 {id:'diamond',name:'마이온 다이아 순환선',type:'가상 시험 노선',
  points:[[320,42],[510,137],[560,137],[600,157],[600,202],[560,222],[320,342],[80,222],[40,202],[40,157],[80,137],[130,137]],
  stops:[{name:'중앙역',segment:0,ratio:.55},{name:'동부역',segment:6,ratio:.5}]},
 {id:'plain',name:'마이온 평지 순환선',type:'가상 시험 노선',
  points:[[115,92],[525,92],[600,129.5],[600,253],[525,290.5],[115,290.5],[40,253],[40,129.5]],
  stops:[{name:'서부역',segment:0,ratio:.5},{name:'남부역',segment:4,ratio:.5}]}
]
