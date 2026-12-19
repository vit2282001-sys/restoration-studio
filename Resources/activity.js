// Report real completion only. An absent total means the OS or service gives no count.
const taskNames={
 chooseForm:["Загрузка бланка","Loading template"],onlineReview:["Анализ OpenAI","OpenAI review"],
 whole:["Проверка всего текста","Full review"],
 load:["Загрузка реестра","Loading register"],save:["Сохранение реестра","Saving register"],
 preferences:["Настройки интерфейса","Interface settings"],

 importSource:["Импорт документа","Importing document"],refreshSource:["Обновление текста","Refreshing text"],
 readExtract:["Чтение фрагмента","Reading excerpt"],exportExtract:["Выгрузка полного текста","Exporting full text"],
 importBackup:["Чтение резервной копии","Reading backup"],export:["Экспорт файла","Exporting file"],
 chooseWord:["Выбор оригинала","Selecting original"],openWord:["Запуск Word","Opening Word"],
 openDataFolder:["Открытие папки","Opening folder"],open:["Открытие сайта","Opening site"],
 chat:["Ответ локальной модели","Local response"],copy:["Копирование","Copying"],
 getOllama:["Открытие страницы Ollama","Opening Ollama site"],status:["Проверка Ollama","Checking Ollama"],
 pull:["Загрузка модели","Downloading model"],unload:["Выгрузка модели","Unloading model"],
 stop:["Остановка","Stopping"],rules:["Проверка по правилам","Checking rules"],review:["Проверка Qwen","Qwen review"],
 restore:["Восстановление реестра","Restoring register"],error:["Операция","Operation"]
};
const jobs=new Set();
function paintJobs(){
 const box=document.querySelector("#operations");
 if(!box)return;
 const lang=language==="en"?1:0,live=[...jobs].filter(j=>!j.result);
 const visible=live.length?live:[...jobs].slice(-1);
 box.hidden=!visible.length;
 box.innerHTML=visible.map(j=>{
  const title=(taskNames[j.op]||taskNames.error)[lang];
  const done=j.result==="done";
  const suffix=({missing:["Нет модели","Model missing"],done:["Готово","Done"],cancel:["Отменено","Cancelled"],fail:["Ошибка","Failed"]}[j.result]||[])[lang];
  const count=j.total?' · '+j.current+' / '+j.total+' ('+Math.floor(100*j.current/j.total)+'%)':'';
  const numeric=done?'value="1" max="1"':j.total?'value="'+j.current+'" max="'+j.total+'"':j.result?'value="0" max="1"':'';
  return '<div class="job '+j.result+'"><span>'+title+count+'</span><progress aria-label="'+title+'" '+numeric+'></progress><b>'+(suffix||'…')+'</b></div>';
 }).join("");
}
function beginTask(op){
 const job={op,result:"",current:0,total:0,
  count(n,max){this.total=max;this.current=n;paintJobs();},
  finish(result="done"){
   if(this.result)return;
   this.result=result;
   jobs.delete(this);jobs.add(this);paintJobs();
   setTimeout(()=>{jobs.delete(this);paintJobs();},result==="fail"?5000:1900);
  }
 };
 for(const old of jobs)if(old.result)jobs.delete(old);
 jobs.add(job);paintJobs();return job;
}
async function call(action,payload={}){
 const op=action==="localEditor"?payload.op:action;
 if(op==="review"||action==="importSource"||action==="refreshSource")return rawCall(action,payload);
 const job=beginTask(op);
 try{
  const value=await rawCall(action,payload);
  const cancel=["export","exportExtract","chooseWord","importBackup"].includes(action)&&!value;
  job.finish(cancel?"cancel":op==="status"&&!value?"missing":"done");
  return value;
 }catch(e){job.finish((op==="status"||op==="chat")&&(assistantBusy?stopped:edStop)?"cancel":"fail");throw e;}
}
