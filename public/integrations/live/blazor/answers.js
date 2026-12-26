(function answerWith(headers) {
  const real = window.fetch.bind(window);
  window.fetch = async (request, options) => {
    const answer = await real(request, options);
    const { status, statusText, url, redirected } = answer;
    const whole = new Response(answer.body, { status, statusText, headers: { ...Object.fromEntries(answer.headers), ...headers } });
    return Object.defineProperties(whole, { url: { value: url }, redirected: { value: redirected } });
  };
})({"blazor-enhanced-nav":"allow"});
