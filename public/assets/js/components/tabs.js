
function initializeTabs(container) {
    const tabList = container.querySelector('.tab-list');
    if (!tabList) return;

    tabList.addEventListener('click', (e) => {
        const button = e.target.closest('.tab-button');
        if (!button) return;

        const targetTabId = button.getAttribute('data-tab');
        
        container.querySelectorAll('.tab-button.active').forEach(btn => btn.classList.remove('active'));
        container.querySelectorAll('.tab-panel.active').forEach(panel => panel.classList.remove('active'));

        button.classList.add('active');

        const targetPanel = container.querySelector(`#${targetTabId}`);
        if (targetPanel) {
            targetPanel.classList.add('active');
        }
    });
}

export { initializeTabs };