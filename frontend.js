(function($){
    function linePath(x1,y1,x2,y2, w, h){
        var x1p = x1/100 * w, y1p = y1/100 * h, x2p = x2/100 * w, y2p = y2/100 * h;
        return "M "+x1p+" "+y1p+" L "+x2p+" "+y2p;
    }

    function openModal($wrap, $hs){
        var title = $hs.data('title') || '';
        var content = $hs.data('content') || '';
        var detached = $hs.data('detached') == 1;
        var mx = parseFloat($hs.data('mx')), my = parseFloat($hs.data('my'));
        var hx = parseFloat($hs.attr('data-x'));
        var hy = parseFloat($hs.attr('data-y'));

        var $imageWrap = $wrap.find('.feat-image-wrap');
        var $modal = $wrap.find('.feat-modal');
        var $backdrop = $wrap.find('.feat-backdrop');
        var $svg = $wrap.find('svg.feat-guideline');

        var targetX = detached && !isNaN(mx) ? mx : hx;
        var targetY = detached && !isNaN(my) ? my : (hy + 4);

        $modal.find('.feat-modal-title').text(title);
        $modal.find('.feat-modal-content').html(content);
        $modal.css({ left: targetX+'%', top: targetY+'%' }).attr('aria-hidden','false').addClass('is-visible');
        $backdrop.removeAttr('hidden');
        $wrap.data('active-hotspot', $hs.attr('data-index'));

        var w = $imageWrap.width(), h = $imageWrap.height();
        var d = linePath(hx, hy, targetX, targetY, w, h);
        $svg.attr({ viewBox: '0 0 '+w+' '+h, width: w, height: h });
        var $path = $('<path />', { d: d, class: 'feat-line' });
        $svg.empty().append($path);
        var len = $path.get(0).getTotalLength();
        $path.css({ 'stroke-dasharray': len, 'stroke-dashoffset': len });
        setTimeout(function(){ $path.css({'stroke-dashoffset': 0}); }, 10);
    }

    function closeModal($wrap){
        $wrap.find('.feat-modal').attr('aria-hidden','true').removeClass('is-visible');
        $wrap.find('.feat-backdrop').attr('hidden','hidden');
        $wrap.find('svg.feat-guideline').empty();
        $wrap.removeData('active-hotspot');
    }

    $(document).on('click', '.feat-hotspot', function(e){
        var $hs = $(this);
        var url = ($hs.data('url') || '').toString().trim();
        if(url){
            // Navigate if URL exists
            var isNewTab = true;
            if(isNewTab){
                window.open(url, '_blank', 'noopener');
            } else {
                window.location.href = url;
            }
            return;
        }
        var $wrap = $(this).closest('.feat-wrap');
        openModal($wrap, $hs);
    });

    $(document).on('click', '.feat-close, .feat-backdrop', function(){
        var $wrap = $(this).closest('.feat-wrap');
        closeModal($wrap);
    });

    var resizeTimer;
    $(window).on('resize', function(){
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function(){
            $('.feat-modal.is-visible').each(function(){
                var $wrap = $(this).closest('.feat-wrap');
                var idx = $wrap.data('active-hotspot');
                if (idx === undefined || idx === null) { return; }
                var $hs = $wrap.find('.feat-hotspot[data-index="'+idx+'"]');
                if ($hs.length) { openModal($wrap, $hs); }
            });
        }, 100);
    });
})(jQuery);
