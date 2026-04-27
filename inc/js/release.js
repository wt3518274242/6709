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
        var errorHtml = '<div class="release-error" style="background-color: #f8d7da; color: #721c24; padding: 15px; border-radius: 4px; margin: 20px 0;">' +
            '<p style="margin: 0;"><strong>' + (message || '加载失败。') + '</strong> 请稍后重试或访问 <a href="https://github.com/MehediH/Tweeten/releases" target="_blank" style="color: #721c24; text-decoration: underline;">GitHub Releases 页面</a> 查看。</p>' +
            '</div>';
        $(".timeline.releases").prepend(errorHtml);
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

    var params = parseUrlParams();
    var version = sanitizeVersion(params["v"]);

    if (version) {
         $.ajax({
            url: "https://api.github.com/repos/MehediH/Tweeten/releases/tags/" + version,
            dataType: "text",
            timeout: 15000,
            success: function(data) {
                try {
                    var releaseData = $.parseJSON(data);

                    if (releaseData && typeof releaseData === 'object') {
                        var name = safeGet(releaseData, 'name', 'Unknown Release');
                        var tagName = safeGet(releaseData, 'tag_name', version);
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
                        $(".indicator").remove();

                        $(".timeline.container").append('<div class="download-release-alt download-release"><span>Download Now:</span><a href="" class="dl-link" target="_blank" title="Download Tweeten for your Windows 7, 8, or 10 PC, today.">Windows (64-bit)</a><a href="" class="dl-link" target="_blank" title="Download Tweeten for your Mac, today.">macOS</a></div>');

                        var assets = safeGet(releaseData, 'assets', []);
                        var downloads = extractDownloadLinks(assets);
                        applyDownloadLinks($(".timeline.container"), downloads);
                    } else {
                        allReleases();
                    }
                } catch (e) {
                    console.error('Failed to process release data:', e);
                    $(".indicator").text("加载版本信息失败，正在显示所有版本...");
                    allReleases();
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error('Failed to fetch release:', textStatus, errorThrown);
                if (jqXHR.status == 404) {
                    $(".indicator").text("We couldn't find the details for version " + version + ". Here are the latest releases:");
                } else {
                    $(".indicator").text("加载版本信息失败，正在显示所有版本...");
                }
                allReleases();
            }
        });
    } else {
        allReleases();
        $(".indicator").fadeOut();  
    }

    function allReleases() {
        Date.prototype.formatMMDDYYYY = function() {
            return (this.getMonth() + 1) + 
            "/" + this.getDate() +
            "/" + this.getFullYear();
        };

        $.ajax({
            url: "https://api.github.com/repos/MehediH/Tweeten/releases",
            dataType: "text",
            timeout: 15000,
            success: function(data) {
                try {
                    var releases = $.parseJSON(data);

                    if (releases && Array.isArray(releases) && releases.length > 0) {
                        $(".indicator").remove();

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
                    } else {
                        $(".indicator").text("No releases found, please check again later.");
                    }
                } catch (e) {
                    console.error('Failed to process releases:', e);
                    $(".indicator").text("加载版本列表失败，请稍后重试。");
                    showReleaseError('加载版本列表失败');
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error('Failed to fetch releases:', textStatus, errorThrown);
                $(".indicator").text("加载版本列表失败，请稍后重试。");
                showReleaseError('无法连接到 GitHub API');
            }
        });
    }
});