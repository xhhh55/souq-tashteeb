// إذا ملفات الموقع منزّلة من قبل، الصفحة الجديدة تنتظر محتواها قبل ما تنعرض، فالانتقال يصير من غرفة لغرفة. أول زيارة ما تنتظر شي
try{if(sessionStorage.getItem('tsh_hot'))document.write('<script type="module" src="js/main.js" blocking="render"><\/script>')}catch{/* الخزن مقفول: يفتح عادي */}
