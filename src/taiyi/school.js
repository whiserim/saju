import {quiz,citation} from './learn.js'
import {signed} from './score.js'

export const intro=`<details class="sheet tyBox" id="tyIntro">
  <summary>처음 오셨나요? 1분 만에 원판 읽기</summary>
  <p>옛날 어느 성에 낯선 사절이 찾아왔습니다. 성문은 지켜야 하고, 이웃 마을로 통하는 길도 필요합니다. 성 안의 군주와 성 밖의 사절, 지금 어느 쪽이 움직이기 쉬울까요?</p>
  <ol>
    <li><b>두 편을 고르세요.</b> 가진 것을 지키는 군주를 주(主), 새로 길을 열려는 사절을 객(客)으로 놓아 봅시다. 같은 사람도 상황에 따라 역할이 달라져요.</li>
    <li><b>금빛 태을을 찾아보세요.</b> 기준점인 태을 주위로 파란 주측과 분홍 객측의 지휘관과 조력자가 보여요. 두 표시가 한곳에 몰려 있으면 서로의 움직임이 불편할 수 있어요.</li>
    <li><b>아래에서 한 수를 고르세요.</b> 점수 차이가 커도 양쪽에 길이 열리는 경우가 있어요. 나의 역할과 가장 큰 걸림돌부터 살피면 숫자가 훨씬 잘 읽혀요.</li>
  </ol><div class="tyChips"><button data-ty="locate" data-val="tai">원판에서 태을 찾기</button><button data-ty="jump" data-val="tySchool">군주의 선택 해보기</button></div>
</details>`

export function strategy(x,choice){
  const m=x.metrics
  const options=[
    ['먼저 길을 내자',m.guest>=60,'직접 길을 여는 순간 새롭게 움직이는 객의 역할을 맡아요. 객측은 '+m.guest+'점입니다.', '사절과 함께 첫 마차를 보내 볼 만해요.','작은 수레 한 대로 먼저 시험해 보는 건 어떨까요?',x.g],
    ['성문을 지키자',m.host>=60,'이미 가진 것을 지키는 주의 입장이에요. 주측은 '+m.host+'점입니다.','성 안의 규칙을 설명하고 문을 열 조건을 정해 보세요.','안에 남는다고 늘 편하지는 않아요. 먼저 부하들이 지친 이유를 들어 보세요.',x.h],
    ['통행 조건을 협상하자',m.conflict<45,'같은 자리에 장수가 겹친 궁은 '+x.contacts+'곳, 태을과 맞선 표시는 '+x.collisions+'개라 갈등 지수가 '+m.conflict+'입니다.','통행료와 시간을 함께 정해 볼 만해요.','한꺼번에 결정하면 말이 엇갈릴 수 있어요. 통행 시간부터 정해 보세요.'],
    ['다음 판까지 기다리자',m.change>=60,'지금의 변화 지수는 '+m.change+'입니다. 제약이 많거나 주객 차이가 클 때 올라가요.','변수가 많으니 먼저 정찰을 보내고 다음 판과 비교해 보세요.','기다리기만 하면 새 길을 놓칠 수도 있어요. 지금 합의할 한 가지를 찾아보세요.']
  ]
  const result=options[choice]
  let answer=''
  if(result){
    const [,ok,reason,yes,no,side]=result
    const row=side?.rows.reduce((a,b)=>ok?(a.points>b.points?a:b):(a.points<b.points?a:b))
    answer=`<div class="tyFocusYear" aria-live="polite"><h3>${ok?'군사의 조언 · 해볼 만합니다':'군사의 조언 · 한 가지를 보완하세요'}</h3>
     <p>${reason} ${ok?yes:no}</p>
     ${row?`<p><b>${row.name} ${signed(row.points)}점</b> ${row.fact} ${row.why}</p>`:''}
     <small>연습 기준은 각각 객측 60 이상, 주측 60 이상, 갈등 45 미만, 변화 60 이상입니다. 여러 선택이 함께 어울릴 수도 있어요.</small></div>`
  }
  return `<h2>당신이 군주라면?</h2>
    <p>성 밖 마을에서 길을 열어 달라고 합니다. 백성들은 교역을 원하지만, 경비대는 어떻게 문을 지킬지 걱정합니다. 위에서 고른 판으로 한 수를 두세요.</p>
    <div class="tyChoices">${options.map(([text],i)=>`<button data-ty="choose" data-val="${i}" aria-pressed="${i===choice}">${text}</button>`).join('')}</div>${answer}`
}
export function lesson({index,answers}){
  const [question,opts,correct,why,vol,ju]=quiz[index]
  const score=answers.filter((ans,i)=>quiz[i][2]===ans).length
  const done=answers[index]!=null,last=index===quiz.length-1
  return `<div class="tyRow"><h2>태을 첫걸음 퀴즈</h2><small>${index+1} / ${quiz.length} · ${score}개 맞힘</small></div>
    <h3>${question}</h3>
    <div class="tyChips">${opts.map((text,i)=>`<button data-ty="answer" data-val="${i}" ${done?'disabled':''} aria-pressed="${answers[index]===i}">${text}</button>`).join('')}</div>
    ${done?`<div aria-live="polite" class="tyFocusYear"><h3>${answers[index]===correct?'맞았어요!':'정답은 '+opts[correct]+'입니다.'}</h3><p>${why} ${vol?citation(vol):''}</p>
    ${last?`<p>열두 문제 중 ${score}개를 맞혔습니다. 이제 원판의 주대장과 객대장을 눌러 직접 풀이를 비교해 보세요.</p>`:''}
    <div class="tyChips">${ju?`<button data-ty="example" data-val="${ju}">양둔 ${ju}국 원판 체험</button>`:''}
    <button data-ty="${last?'reset':'next'}">${last?'다시 풀기':'다음 문제 →'}</button></div></div>`:'<p class="tyNote">답을 고르면 이유와 출전을 보여 드려요. 문제는 위에서 선택한 시각과 독립된 예제입니다.</p>'}`
}
