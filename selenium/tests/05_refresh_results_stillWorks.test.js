const {T,run,search,waitVisible,futureDates,assert} = require('./_helpers');
// After a refresh the list is fetched again, so wait for it instead of counting immediately.
run('05_refresh_results',async driver=>{
 await search(driver,futureDates());await waitVisible(driver,T('hotel-name'));await driver.navigate().refresh();
 await waitVisible(driver,T('hotel-name'));
 assert.ok((await driver.findElements(T('hotel-name'))).length>0);
});
