// Opens the paper of the chosen day. Without this script the pile of links still works.
const form = document.querySelector('.oldpick');
if (form) {
  form.hidden = false;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = document.querySelector(`.oldpile a[href*="papers/${CSS.escape(form.elements.oldday.value)}/"]`);
    if (a) location.href = a.href; else form.querySelector('[role=status]').textContent = 'ആ ദിവസത്തെ പത്രം ഇവിടെയില്ല. മറ്റൊരു ദിവസം നോക്കൂ.';
  });
}
