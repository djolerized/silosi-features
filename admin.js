(function($){
    function pct(n){ return Math.max(0, Math.min(100, n)); }

    function colorInput(val){ return $('<input type="text" class="feat-color" />').val(val || '#ff3b30'); }

    function renderList(hotspots){
        var $list = $('#feat-list').empty();
        hotspots.forEach(function(h, idx){
            h.color = h.color || '#ff3b30';
            h.size = h.size || 16;
            var row = $('<div class="feat-row" />');
            row.append('<div class="feat-row-head"><strong>Hotspot '+(idx+1)+'</strong><button type="button" class="button-link feat-remove" data-i="'+idx+'">Remove</button></div>');
            var fields = $('<div class="feat-fields" />');
            fields.append('<label>Title<br><input type="text" class="feat-title" data-i="'+idx+'" value="'+(h.title||'').replace(/"/g,'&quot;')+'"></label>');
            fields.append('<label>Content<br><textarea class="feat-content" data-i="'+idx+'">'+(h.content||'')+'</textarea></label>');
            fields.append('<label>URL (optional; if set, clicking the hotspot opens the link)<br><input type="url" class="feat-url" data-i="'+idx+'" value="'+(h.url||'')+'"></label>');
            fields.append('<div class="feat-grid">\
                <label>X (%)<br><input type="number" step="0.1" class="feat-x" data-i="'+idx+'" value="'+(h.x||50)+'"></label>\
                <label>Y (%)<br><input type="number" step="0.1" class="feat-y" data-i="'+idx+'" value="'+(h.y||50)+'"></label>\
            </div>');
            var styleGrid = $('<div class="feat-grid">\
                <label>Color<br><input type="text" class="feat-color" data-i="'+idx+'" value="'+(h.color||'#ff3b30')+'"></label>\
                <label>Size (px)<br><input type="number" min="8" max="120" class="feat-size" data-i="'+idx+'" value="'+(h.size||16)+'"></label>\
            </div>');
            fields.append(styleGrid);
            var chk = $('<label class="feat-detached"><input type="checkbox" class="feat-detached-input" data-i="'+idx+'" '+(h.detached?'checked':'')+'> Detached modal (place popup manually)</label>');
            fields.append(chk);
            var modalGrid = $('<div class="feat-grid feat-modal-pos" '+(h.detached?'':'style="display:none"')+'>\
                <label>Modal X (%)<br><input type="number" step="0.1" class="feat-mx" data-i="'+idx+'" value="'+(h.mx!=null?h.mx:60)+'"></label>\
                <label>Modal Y (%)<br><input type="number" step="0.1" class="feat-my" data-i="'+idx+'" value="'+(h.my!=null?h.my:60)+'"></label>\
            </div>');
            fields.append(modalGrid);
            row.append(fields);
            $list.append(row);
        });
        // init color pickers
        $('.feat-color').wpColorPicker({
            change: function(event, ui){
                var i = parseInt($(this).data('i'),10);
                window._featHotspots[i].color = ui.color.toString();
                saveToField(window._featHotspots);
                renderOverlay(window._featHotspots);
            },
            clear: function(){
                var i = parseInt($(this).data('i'),10);
                window._featHotspots[i].color = '#ff3b30';
                saveToField(window._featHotspots);
                renderOverlay(window._featHotspots);
            }
        });
    }

    function renderOverlay(hotspots){
        var $ov = $('#feat-stage-overlay');
        if (!$ov.length) return;
        $ov.empty();
        hotspots.forEach(function(h, idx){
            var size = h.size || 16;
            var color = h.color || '#ff3b30';
            var dot = $('<div class="feat-dot" data-i="'+idx+'"><span></span></div>')
                .css({
                    left: (h.x||50)+'%',
                    top: (h.y||50)+'%',
                    width: size+'px',
                    height: size+'px',
                    background: color,
                    boxShadow: '0 0 0 8px ' + color + '30'
                })
                .appendTo($ov)
                .draggable({
                    containment: "parent",
                    drag: function(e, ui){
                        var w = $ov.width(), hgt = $ov.height();
                        var x = Math.max(0, Math.min(100, ui.position.left / w * 100));
                        var y = Math.max(0, Math.min(100, ui.position.top / hgt * 100));
                        hotspots[idx].x = x; hotspots[idx].y = y;
                        saveToField(hotspots);
                    }
                });
            if(h.detached){
                var sq = $('<div class="feat-square" data-i="'+idx+'"></div>')
                    .css({left: (h.mx!=null?h.mx:60)+'%', top: (h.my!=null?h.my:60)+'%'}).appendTo($ov)
                    .draggable({
                        containment: "parent",
                        drag: function(e, ui){
                            var w = $ov.width(), hgt = $ov.height();
                            var x = Math.max(0, Math.min(100, ui.position.left / w * 100));
                            var y = Math.max(0, Math.min(100, ui.position.top / hgt * 100));
                            hotspots[idx].mx = x; hotspots[idx].my = y;
                            saveToField(hotspots);
                        }
                    });
            }
        });
    }

    function saveToField(hotspots){
        $('#feat-hotspots-field').val(JSON.stringify(hotspots));
    }

    $(document).ready(function(){
        var $app = $('#feat-admin-app');
        if(!$app.length) return;

        var hotspots = [];
        try { hotspots = JSON.parse($('#feat-hotspots-field').val() || '[]') || []; } catch(e){ hotspots=[]; }
        window._featHotspots = hotspots;

        renderList(hotspots);
        renderOverlay(hotspots);

        $('#feat-add-hotspot').on('click', function(){
            hotspots.push({x:50,y:50,title:'',content:'',detached:0,mx:60,my:60,url:'',color:'#ff3b30',size:16});
            saveToField(hotspots);
            renderList(hotspots);
            renderOverlay(hotspots);
        });
        $('#feat-clear-hotspots').on('click', function(){
            if(confirm('Remove all hotspots?')){
                hotspots.length = 0;
                saveToField(hotspots);
                renderList(hotspots);
                renderOverlay(hotspots);
            }
        });
        $('#feat-list').on('input', 'input.feat-title, textarea.feat-content, input.feat-url', function(){
            var i = parseInt($(this).data('i'),10);
            if($(this).hasClass('feat-title')) hotspots[i].title = $(this).val();
            if($(this).hasClass('feat-content')) hotspots[i].content = $(this).val();
            if($(this).hasClass('feat-url')) hotspots[i].url = $(this).val();
            saveToField(hotspots);
        });
        $('#feat-list').on('input change', 'input.feat-x, input.feat-y, input.feat-mx, input.feat-my, input.feat-size', function(){
            var i = parseInt($(this).data('i'),10);
        });
        $('#feat-list').on('input change', 'input.feat-x, input.feat-y, input.feat-mx, input.feat-my', function(){
            var i = parseInt($(this).data('i'),10);
            var v = Math.max(0, Math.min(100, parseFloat($(this).val()||0)));
            if($(this).hasClass('feat-x')) hotspots[i].x = v;
            if($(this).hasClass('feat-y')) hotspots[i].y = v;
            if($(this).hasClass('feat-mx')) hotspots[i].mx = v;
            if($(this).hasClass('feat-my')) hotspots[i].my = v;
            saveToField(hotspots);
            renderOverlay(hotspots);
        });
        $('#feat-list').on('input change', 'input.feat-size', function(){
            var i = parseInt($(this).data('i'),10);
            var v = parseInt($(this).val(),10); if(isNaN(v)) v = 16;
            v = Math.max(8, Math.min(120, v));
            hotspots[i].size = v;
            saveToField(hotspots);
            renderOverlay(hotspots);
        });
        $('#feat-list').on('change', '.feat-detached-input', function(){
            var i = parseInt($(this).data('i'),10);
            hotspots[i].detached = $(this).is(':checked')?1:0;
            if(hotspots[i].detached && (hotspots[i].mx==null || hotspots[i].my==null)){
                hotspots[i].mx = 60; hotspots[i].my = 60;
            }
            saveToField(hotspots);
            renderList(hotspots);
            renderOverlay(hotspots);
        });
        $('#feat-list').on('click', '.feat-remove', function(){
            var i = parseInt($(this).data('i'),10);
            hotspots.splice(i,1);
            saveToField(hotspots);
            renderList(hotspots);
            renderOverlay(hotspots);
        });
    });
})(jQuery);
