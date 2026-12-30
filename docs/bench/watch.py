import os,sys,time,shutil
src,dst=sys.argv[1:]; last=None; n=0
while True:
    try:
        m=os.stat(src).st_mtime_ns
        if last is None: last=m
        elif m!=last:
            time.sleep(1); n+=1; shutil.copy(src,f'{dst}-{n}.json'); last=os.stat(src).st_mtime_ns
    except FileNotFoundError:
        last=0
    time.sleep(0.5)
