// 11 Dec (Hayden): "make all of the columns scrollable". Every column now holds everyone in it, not just what fits,
// and scrolls on its own (styles in v2.css). Cards keep a fixed height instead of stretching to fill the column.
(function(){
  window.fit5 = () => 100000;
  window.boardFit5 = function(){ const bd = document.querySelector('.bd3'); if (bd) bd.style.setProperty('--cdh', '60px'); return false; };
})();
