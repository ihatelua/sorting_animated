// js/core/tracer.js
window.SortTrace = (() => {
  const els = {
    algoName: null,
    code: null,
    stack: null,
    tree: null,
  };

  // algo -> pseudocode lines
  const CODE = {
    quick: {
      name: '퀵 정렬',
      lines: [
        { key:'qs.enter', depth:0, text:'quickSort(lo, hi)' },
        { key:'qs.base',  depth:1, text:'if lo >= hi: return' },
        { key:'partition.start', depth:1, text:'p = partition(lo, hi)' },
        { key:'partition.loop',  depth:2, text:'for j in lo..hi-1:' },
        { key:'partition.cmp',   depth:3, text:'if a[j] < pivot: swap(i, j), i++' },
        { key:'partition.pivot', depth:2, text:'swap(pivot, i)' },
        { key:'partition.done',  depth:1, text:'return i' },
        { key:'qs.left',  depth:1, text:'quickSort(lo, p-1)' },
        { key:'qs.right', depth:1, text:'quickSort(p+1, hi)' },
      ]
    },
    merge: {
      name: '병합 정렬',
      lines: [
        { key:'ms.enter', depth:0, text:'mergeSort(lo, hi)' },
        { key:'ms.base',  depth:1, text:'if lo >= hi: return' },
        { key:'ms.split', depth:1, text:'mid = (lo+hi)//2' },
        { key:'ms.left',  depth:1, text:'mergeSort(lo, mid)' },
        { key:'ms.right', depth:1, text:'mergeSort(mid+1, hi)' },
        { key:'merge.start', depth:1, text:'merge(lo, mid, hi)' },
        { key:'merge.loop',  depth:2, text:'while L and R: pick smaller -> write' },
        { key:'merge.flush', depth:2, text:'flush remaining -> write' },
      ]
    },
    intro: {
      name: '인트로 정렬',
      lines: [
        { key:'intro.enter', depth:0, text:'introSort(lo, hi, depth)' },
        { key:'intro.base',  depth:1, text:'if len <= 1: return' },
        { key:'intro.small', depth:1, text:'if len <= T: insertionSort(lo, hi)' },
        { key:'intro.depth', depth:1, text:'if depth == 0: heapSort(lo, hi)' },
        { key:'intro.part',  depth:1, text:'p = partition(lo, hi)' },
        { key:'intro.left',  depth:1, text:'introSort(lo, p-1, depth-1)' },
        { key:'intro.right', depth:1, text:'introSort(p+1, hi, depth-1)' },
      ]
    }
  };

  let currentAlgo = '';
  let lineMap = new Map(); // key -> element

  // recursion visualization data
  let stack = []; // [{algo, lo, hi, depth, label}]
  let nodes = []; // [{id,parent,algo,lo,hi,depth,state}]
  let nodeIdSeq = 1;

  let renderQueued = false;

  function bindDom(){
    if (!els.algoName) els.algoName = document.getElementById('traceAlgoName');
    if (!els.code) els.code = document.getElementById('traceCode');
    if (!els.stack) els.stack = document.getElementById('recStack');
    if (!els.tree) els.tree = document.getElementById('recTree');
  }

  function setAlgo(algoId){
    bindDom();
    currentAlgo = algoId || '';
    lineMap.clear();
    if (!els.code) return;

    const def = CODE[currentAlgo];
    els.algoName.textContent = def ? def.name : '-';
    els.code.innerHTML = '';

    if (!def) return;

    for (const ln of def.lines){
      const div = document.createElement('div');
      div.className = 'code-line';
      div.dataset.key = ln.key;
      div.dataset.depth = String(ln.depth || 0);
      div.textContent = ln.text;
      els.code.appendChild(div);
      lineMap.set(ln.key, div);
    }
  }

  function clearActiveLine(){
    for (const el of lineMap.values()){
      el.classList.remove('active');
    }
  }

  function line(key){
    if (!currentAlgo) return;
    const el = lineMap.get(key);
    if (!el) return;

    clearActiveLine();
    el.classList.add('active');
  }

  function pushRange({ algo, lo, hi, label }){
    bindDom();
    const a = algo || currentAlgo || '';
    const depth = stack.length;

    const entry = { algo: a, lo, hi, depth, label: label || `${lo}~${hi}` };
    stack.push(entry);

    const parent = nodes.length ? nodes[nodes.length - 1] : null;
    const node = {
      id: nodeIdSeq++,
      parent: parent ? parent.id : 0,
      algo: a,
      lo, hi,
      depth,
      label: entry.label,
      state: 'active'
    };
    nodes.push(node);

    queueRender();
  }

  function popRange(){
    if (!stack.length) return;
    stack.pop();

    // 마지막 active 노드를 done 처리
    for (let i = nodes.length - 1; i >= 0; i--){
      if (nodes[i].state === 'active'){
        nodes[i].state = 'done';
        break;
      }
    }
    queueRender();
  }

  function resetRec(){
    stack = [];
    nodes = [];
    nodeIdSeq = 1;
    queueRender();
  }

  function queueRender(){
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      render();
    });
  }

  function render(){
    bindDom();
    if (!els.stack || !els.tree) return;

    // stack chips
    els.stack.innerHTML = '';
    stack.forEach((s, idx) => {
      const chip = document.createElement('div');
      chip.className = 'rec-chip' + (idx === stack.length - 1 ? ' active' : '');
      chip.textContent = `${s.label}`;
      els.stack.appendChild(chip);
    });

    // tree nodes (최근 80개까지만)
    const view = nodes.slice(-80);
    els.tree.innerHTML = '';
    for (const n of view){
      const div = document.createElement('div');
      div.className = 'rec-node' + (n.state === 'active' ? ' active' : ' done');
      div.dataset.depth = String(n.depth);
      div.textContent = `${n.label}`;
      els.tree.appendChild(div);
    }
  }

  function start(algoId){
    setAlgo(algoId);
    clearActiveLine();
    resetRec();
  }

  function stop(){
    clearActiveLine();
    // 재귀는 그대로 두고 종료 상태만 남김(원하면 resetRec()로 싹 지워도 됨)
  }

  return {
    setAlgo,
    start,
    stop,

    line,

    pushRange,
    popRange,

    resetRec,
  };
})();
