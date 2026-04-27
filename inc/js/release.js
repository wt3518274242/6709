$( document ).ready(function() {

    $(document).ready(function(){
        $('a[href^="#"]').on('click',function (e) {
            e.preventDefault();

            var target = this.hash;
            var $target = $(target);

            $('html, body').stop().animate({
                'scrollTop': $target.offset().top
            }, 900, 'swing', function () {
                window.location.hash = target;
            });
        });
    });

    function showLoading() {
        $(".indicator").show();
        $(".indicator").text("Loading...");
    }

    function hideLoading() {
        $(".indicator").hide();
    }

    function showStatus(message, type) {
        var $status = $(".status-message");
        $status.show();
        $status.html(message);
        
        if (type === 'error') {
            $status.css({
                'background-color': '#f8d7da',
                'color': '#721c24',
                'border': '1px solid #f5c6cb'
            });
        } else if (type === 'warning') {
            $status.css({
                'background-color': '#fff3cd',
                'color': '#856404',
                'border': '1px solid #ffeeba'
            });
        } else if (type === 'success') {
            $status.css({
                'background-color': '#d4edda',
                'color': '#155724',
                'border': '1px solid #c3e6cb'
            });
        } else {
            $status.css({
                'background-color': '#d1ecf1',
                'color': '#0c5460',
                'border': '1px solid #bee5eb'
            });
        }
    }

    function clearStatus() {
        $(".status-message").hide();
        $(".status-message").empty();
    }

    function sanitizeVersion(version) {
        if (!version || typeof version !== 'string') {
            return null;
        }
        var trimmed = version.trim();
        if (trimmed === '') {
            return null;
        }
        var validChars = /^[a-zA-Z0-9\.\-_]+$/;
        if (!validChars.test(trimmed)) {
            return null;
        }
        return trimmed;
    }

    function safeGet(obj, key, defaultValue) {
        if (!obj || typeof obj !== 'object') {
            return defaultValue;
        }
        var value = obj[key];
        return value !== undefined ? value : defaultValue;
    }

    function formatDate(dateString) {
        try {
            var date = new Date(dateString);
            if (isNaN(date.getTime())) {
                return 'Unknown Date';
            }
            return (date.getMonth() + 1) + 
                   "/" + date.getDate() +
                   "/" + date.getFullYear();
        } catch (e) {
            return 'Unknown Date';
        }
    }

    function extractDownloadLinks(assets) {
        var w64 = "";
        var mac = "";

        if (assets && Array.isArray(assets) && assets.length > 0) {
            for (var i = 0; i < assets.length; i++) {
                var asset = assets[i];
                if (asset && asset.name && asset.browser_download_url) {
                    if (asset.name.includes("darwin")) {
                        mac = asset.browser_download_url;
                    }
                    if (asset.name === "TweetenSetup.exe") {
                        w64 = asset.browser_download_url;
                    }
                }
            }
        }

        return { w64: w64, mac: mac };
    }

    function applyDownloadLinks(container, downloads) {
        if (!container || container.length === 0) {
            return;
        }

        container.find(".dl-link").each(function() {
            var $this = $(this);
            if ($this.attr("href") === "") {
                var text = $this[0].textContent;

                if (text.includes("macOS") && downloads.mac) {
                    $this.attr("href", downloads.mac);
                }

                if (text.includes("64-bit") && downloads.w64) {
                    $this.attr("href", downloads.w64);
                }
            }
        });
    }

    function showReleaseError(message) {
        var errorHtml = '<strong>' + (message || '加载失败。') + '</strong> 请稍后重试或访问 <a href="https://github.com/MehediH/Tweeten/releases" target="_blank" style="color: #721c24; text-decoration: underline;">GitHub Releases 页面</a> 查看。';
        showStatus(errorHtml, 'error');
    }

    function parseUrlParams() {
        var qs = document.location.search.split('+').join(' ');
        var params = {};
        var tokens;
        var re = /[?&]?([^=]+)=([^&]*)/g;

        try {
            while (tokens = re.exec(qs)) {
                params[decodeURIComponent(tokens[1])] = decodeURIComponent(tokens[2]);
            }
        } catch (e) {
            console.error('Failed to parse URL parameters:', e);
        }

        return params;
    }

    function clearAllContent() {
        $(".tweeten-release").empty();
        $(".timeline.container").children().not(".indicator").not(".status-message").not(".tweeten-release").remove();
        $("header .donthide").text("Tweeten Updates");
        $("header p").text("All the latest Tweeten updates, changelogs, and download links.");
    }

    function renderSingleRelease(releaseData) {
        var name = safeGet(releaseData, 'name', 'Unknown Release');
        var tagName = safeGet(releaseData, 'tag_name', '');
        var body = safeGet(releaseData, 'body', '');

        $("header .donthide").text(name);
        $("header p").text("Tweeten " + tagName + " changelog, and download links.");

        var bodyHtml = '';
        if (body) {
            try {
                var converter = new showdown.Converter();
                bodyHtml = converter.makeHtml(body);
            } catch (e) {
                console.error('Failed to convert markdown:', e);
                bodyHtml = '<p>' + body + '</p>';
            }
        }

        $(".timeline.container").append(bodyHtml);

        $(".timeline.container").append('<div class="download-release-alt download-release"><span>Download Now:</span><a href="" class="dl-link" target="_blank" title="Download Tweeten for your Windows 7, 8, or 10 PC, today.">Windows (64-bit)</a><a href="" class="dl-link" target="_blank" title="Download Tweeten for your Mac, today.">macOS</a></div>');

        var assets = safeGet(releaseData, 'assets', []);
        var downloads = extractDownloadLinks(assets);
        applyDownloadLinks($(".timeline.container"), downloads);

        clearStatus();
        hideLoading();
    }

    function renderReleasesList(releases) {
        if (!releases || !Array.isArray(releases) || releases.length === 0) {
            showStatus('No releases found, please check again later.', 'warning');
            hideLoading();
            return;
        }

        for (var i = 0; i < releases.length; i++) {
            var release = releases[i];
            
            var tag = safeGet(release, 'tag_name', '');
            var name = safeGet(release, 'name', 'Unknown Release');
            var body = safeGet(release, 'body', '');
            var publishedAt = safeGet(release, 'published_at', null);
            var releaseDate = formatDate(publishedAt);

            var bodyHtml = '';
            if (body) {
                try {
                    var converter = new showdown.Converter();
                    bodyHtml = converter.makeHtml(body);
                } catch (e) {
                    console.error('Failed to convert markdown for release:', tag, e);
                    bodyHtml = '<p>' + body + '</p>';
                }
            }

            $(".tweeten-release").append('<li><time class="tweeten_tmtime"><span>' + releaseDate + '</span> <span>' + tag + '</span></time><div class="tweeten_tmicon tweeten_tmicon-phone"></div><div class="tweeten_tmlabel"><h2>' + name + '</h2>' + bodyHtml + '<div class="download-release"><span>Download Now:</span><a href="" class="dl-link" target="_blank" title="Download Tweeten for your Windows 7, 8, or 10 PC, today.">Windows (64-bit)</a><a href="" class="dl-link" target="_blank" title="Download Tweeten for your Mac, today.">macOS</a></div></div></li>');

            var assets = safeGet(release, 'assets', []);
            var downloads = extractDownloadLinks(assets);

            var $lastItem = $(".tweeten-release li").last();
            applyDownloadLinks($lastItem, downloads);
        }

        hideLoading();
    }

    function loadSpecificVersion(version) {
        showLoading();
        clearStatus();
        clearAllContent();

        $.ajax({
            url: "https://api.github.com/repos/MehediH/Tweeten/releases/tags/" + version,
            dataType: "text",
            timeout: 15000,
            success: function(data) {
                try {
                    var releaseData = $.parseJSON(data);

                    if (releaseData && typeof releaseData === 'object' && !releaseData.message) {
                        renderSingleRelease(releaseData);
                    } else {
                        var fallbackMsg = 'The version <strong>' + version + '</strong> was not found. Showing all releases instead.';
                        showStatus(fallbackMsg, 'warning');
                        loadAllReleases(true);
                    }
                } catch (e) {
                    console.error('Failed to process release data:', e);
                    var fallbackMsg = 'Failed to load version <strong>' + version + '</strong>. Showing all releases instead.';
                    showStatus(fallbackMsg, 'warning');
                    loadAllReleases(true);
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error('Failed to fetch release:', textStatus, errorThrown);
                
                var fallbackMsg;
                if (jqXHR.status == 404) {
                    fallbackMsg = 'The version <strong>' + version + '</strong> was not found. Showing all releases instead.';
                } else if (textStatus === 'timeout') {
                    fallbackMsg = 'Request timed out while loading version <strong>' + version + '</strong>. Showing all releases instead.';
                } else {
                    fallbackMsg = 'Failed to load version <strong>' + version + '</strong>. Showing all releases instead.';
                }
                
                showStatus(fallbackMsg, 'warning');
                loadAllReleases(true);
            }
        });
    }

    function loadAllReleases(isFallback) {
        if (!isFallback) {
            showLoading();
            clearStatus();
            clearAllContent();
        } else {
            clearAllContent();
        }

        $.ajax({
            url: "https://api.github.com/repos/MehediH/Tweeten/releases",
            dataType: "text",
            timeout: 15000,
            success: function(data) {
                try {
                    var releases = $.parseJSON(data);

                    if (releases && Array.isArray(releases) && releases.length > 0) {
                        renderReleasesList(releases);
                    } else {
                        if (!isFallback) {
                            showStatus('No releases found, please check again later.', 'warning');
                        }
                        hideLoading();
                    }
                } catch (e) {
                    console.error('Failed to process releases:', e);
                    if (!isFallback) {
                        showReleaseError('加载版本列表失败');
                    }
                    hideLoading();
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error('Failed to fetch releases:', textStatus, errorThrown);
                if (!isFallback) {
                    showReleaseError('无法连接到 GitHub API');
                }
                hideLoading();
            }
        });
    }

    var params = parseUrlParams();
    var version = sanitizeVersion(params["v"]);

    if (version) {
        loadSpecificVersion(version);
    } else {
        loadAllReleases(false);
    }
});
